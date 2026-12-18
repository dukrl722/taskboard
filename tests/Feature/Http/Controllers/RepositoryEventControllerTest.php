<?php

declare(strict_types = 1);

use App\Enums\CheckStatus;
use App\Enums\PullRequestState;
use App\Enums\ReviewStatus;
use App\Models\Branch;
use App\Models\CodeHostConnection;
use App\Models\Column;
use App\Models\Issue;
use App\Models\Project;
use App\Models\PullRequest;
use App\Models\Repository;
use Illuminate\Testing\TestResponse;
use Symfony\Component\HttpFoundation\Response;

use function Pest\Laravel\withHeaders;

/**
 * @param  array<string, string>  $headers
 * @param  array<string, mixed>  $payload
 * @return TestResponse<Response>
 */
function deliverRepositoryEvent(Repository $repository, array $headers, array $payload, ?string $signatureHeader = null): TestResponse
{
    $body = (string) json_encode($payload);

    if ($signatureHeader !== null) {
        $headers[$signatureHeader] = 'sha256='.hash_hmac('sha256', $body, $repository->webhook_secret);
    }

    return withHeaders($headers)->postJson(route('repositories.events.store', $repository), $payload);
}

/**
 * @return array{Repository, Issue}
 */
function repositoryWithIssue(?CodeHostConnection $connection = null): array
{
    $project = $connection->project ?? Project::factory()->create(['key' => 'MH']);
    $connection ??= CodeHostConnection::factory()->for($project)->create();
    $issue = Issue::factory()->for(Column::factory()->for($project))->create(['number' => 104]);

    return [Repository::factory()->for($connection, 'connection')->create(), $issue];
}

it('refuses deliveries with a wrong signature', function (): void {
    [$repository] = repositoryWithIssue();

    withHeaders(['X-GitHub-Event' => 'push', 'X-Hub-Signature-256' => 'sha256=wrong'])
        ->postJson(route('repositories.events.store', $repository), ['ref' => 'refs/heads/main'])
        ->assertStatus(Response::HTTP_UNAUTHORIZED);

    expect(Branch::query()->count())->toBe(0);
});

it('records a pushed branch and links the items its name and commits mention', function (): void {
    [$repository, $issue] = repositoryWithIssue();
    $other = Issue::factory()->for($issue->column)->create(['number' => 105]);

    deliverRepositoryEvent($repository, ['X-GitHub-Event' => 'push'], [
        'ref' => 'refs/heads/feature/mh-104-login',
        'commits' => [['message' => 'Add the login form'], ['message' => 'MH-105 Fix the button']],
        'head_commit' => ['timestamp' => '2026-12-18T10:00:00Z'],
    ], 'X-Hub-Signature-256')->assertNoContent();

    $branch = $repository->branches()->sole();

    expect($branch->name)->toBe('feature/mh-104-login')
        ->and($branch->commits_count)->toBe(2)
        ->and($branch->issues()->pluck('issues.id')->sort()->values()->all())->toBe([$issue->id, $other->id]);
});

it('moves the linked items to the merge column when a pull request is merged', function (): void {
    $project = Project::factory()->create(['key' => 'MH']);
    $done = Column::factory()->done()->for($project)->create();
    [$repository, $issue] = repositoryWithIssue(CodeHostConnection::factory()->for($project)->create(['merged_column_id' => $done->id]));

    deliverRepositoryEvent($repository, ['X-GitHub-Event' => 'pull_request'], ['pull_request' => [
        'number' => 7,
        'title' => 'MH-104 Login page',
        'merged' => true,
        'state' => 'closed',
        'head' => ['ref' => 'feature/login'],
        'base' => ['ref' => 'main'],
        'user' => ['login' => 'ana'],
        'html_url' => 'https://github.com/acme/app/pull/7',
    ]], 'X-Hub-Signature-256')->assertNoContent();

    expect($repository->pullRequests()->sole()->state)->toBe(PullRequestState::Merged)
        ->and($issue->fresh()?->column_id)->toBe($done->id);
});

it('moves the linked items to the review column when a draft pull request becomes ready', function (): void {
    $project = Project::factory()->create(['key' => 'MH']);
    $review = Column::factory()->for($project)->create();
    [$repository, $issue] = repositoryWithIssue(CodeHostConnection::factory()->for($project)->create(['opened_column_id' => $review->id]));
    PullRequest::factory()->for($repository)->create(['number' => 8, 'state' => PullRequestState::Draft]);

    deliverRepositoryEvent($repository, ['X-GitHub-Event' => 'pull_request'], ['pull_request' => [
        'number' => 8,
        'title' => 'Login page',
        'state' => 'open',
        'draft' => false,
        'head' => ['ref' => 'feature/MH-104-login'],
        'base' => ['ref' => 'main'],
        'user' => ['login' => 'ana'],
        'html_url' => 'https://github.com/acme/app/pull/8',
    ]], 'X-Hub-Signature-256');

    expect($issue->fresh()?->column_id)->toBe($review->id);
});

it('marks failing checks on the open pull requests of a branch', function (): void {
    [$repository] = repositoryWithIssue();
    $open = PullRequest::factory()->for($repository)->create(['source_branch' => 'feature/login']);
    $merged = PullRequest::factory()->merged()->for($repository)->create(['source_branch' => 'feature/login']);

    deliverRepositoryEvent($repository, ['X-GitHub-Event' => 'workflow_run'], [
        'action' => 'completed',
        'workflow_run' => ['head_branch' => 'feature/login', 'conclusion' => 'failure'],
    ], 'X-Hub-Signature-256');

    expect($open->fresh()?->checks)->toBe(CheckStatus::Failed)
        ->and($merged->fresh()?->checks)->toBeNull();
});

it('records an approved GitLab merge request checked by its token', function (): void {
    [$repository, $issue] = repositoryWithIssue(CodeHostConnection::factory()->gitLab()->for(Project::factory()->state(['key' => 'MH']))->create());

    deliverRepositoryEvent($repository, ['X-Gitlab-Event' => 'Merge Request Hook', 'X-Gitlab-Token' => $repository->webhook_secret], [
        'user' => ['username' => 'carla'],
        'object_attributes' => [
            'iid' => 12,
            'action' => 'approved',
            'title' => 'MH-104 Login page',
            'state' => 'opened',
            'source_branch' => 'feature/login',
            'target_branch' => 'main',
            'url' => 'https://gitlab.com/acme/app/-/merge_requests/12',
        ],
    ])->assertNoContent();

    $pullRequest = $repository->pullRequests()->sole();

    expect($pullRequest->review)->toBe(ReviewStatus::Approved)
        ->and($pullRequest->author)->toBe('carla')
        ->and($pullRequest->issues()->pluck('issues.id')->all())->toBe([$issue->id]);
});

it('forgets a branch deleted on Bitbucket', function (): void {
    [$repository] = repositoryWithIssue(CodeHostConnection::factory()->bitbucket()->create());
    Branch::factory()->for($repository)->create(['name' => 'feature/login']);

    deliverRepositoryEvent($repository, ['X-Event-Key' => 'repo:push'], ['push' => ['changes' => [
        ['new' => null, 'old' => ['type' => 'branch', 'name' => 'feature/login']],
    ]]], 'X-Hub-Signature')->assertNoContent();

    expect($repository->branches()->count())->toBe(0);
});
