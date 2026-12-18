<?php

declare(strict_types = 1);

namespace App\CodeHosts;

use App\Enums\CheckStatus;
use App\Enums\CodeHost;
use App\Enums\PullRequestState;
use App\Enums\ReviewStatus;
use App\Models\CodeHostConnection;
use App\Models\Repository;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class GitHubDriver extends CodeHostDriver
{
    public function authorizationUrl(string $state): string
    {
        return $this->host()->url().'/login/oauth/authorize?'.http_build_query([
            'client_id' => $this->config('client_id'),
            'redirect_uri' => $this->redirectUri(),
            'scope' => 'repo admin:repo_hook',
            'state' => $state,
        ]);
    }

    public function requestToken(string $code): AccessToken
    {
        $token = Http::acceptJson()->throw()->post($this->host()->url().'/login/oauth/access_token', [
            'client_id' => $this->config('client_id'),
            'client_secret' => $this->config('client_secret'),
            'code' => $code,
            'redirect_uri' => $this->redirectUri(),
        ])->json('access_token');

        if (! is_string($token)) {
            throw new CodeHostException('GitHub did not return an access token.');
        }

        $account = Http::baseUrl($this->apiUrl())->withToken($token)->acceptJson()->throw()->get('user')->json('login');

        return new AccessToken($token, null, null, (string) $account);
    }

    public function repositories(CodeHostConnection $connection): array
    {
        /** @var list<array{id: int, full_name: string, html_url: string}> $repositories */
        $repositories = $this->api($connection)->throw()->get('user/repos', ['per_page' => 100, 'sort' => 'updated'])->json();

        return array_map(fn(array $repository): RemoteRepository => new RemoteRepository(
            (string) $repository['id'],
            $repository['full_name'],
            $repository['html_url'],
        ), $repositories);
    }

    public function repository(CodeHostConnection $connection, string $fullName): ?RemoteRepository
    {
        $response = $this->api($connection)->get("repos/{$fullName}");

        if ($response->notFound()) {
            return null;
        }

        $response->throw();

        return new RemoteRepository((string) $response->json('id'), (string) $response->json('full_name'), (string) $response->json('html_url'));
    }

    public function createWebhook(Repository $repository, string $url): string
    {
        return (string) $this->api($repository->connection)->throw()->post("repos/{$repository->full_name}/hooks", [
            'name' => 'web',
            'active' => true,
            'events' => ['push', 'pull_request', 'pull_request_review', 'workflow_run'],
            'config' => ['url' => $url, 'content_type' => 'json', 'secret' => $repository->webhook_secret, 'insecure_ssl' => '0'],
        ])->json('id');
    }

    public function deleteWebhook(Repository $repository): void
    {
        $response = $this->api($repository->connection)->delete("repos/{$repository->full_name}/hooks/{$repository->webhook_id}");

        if (! $response->notFound()) {
            $response->throw();
        }
    }

    public function verifies(Request $request, Repository $repository): bool
    {
        return $this->signed($request, $repository, 'X-Hub-Signature-256');
    }

    public function events(Request $request): array
    {
        return match ($request->header('X-GitHub-Event')) {
            'push' => $this->push($request),
            'pull_request' => [$this->pullRequest($request)],
            'pull_request_review' => $this->review($request),
            'workflow_run' => $this->checks($request),
            default => [],
        };
    }

    public function newPullRequestUrl(Repository $repository, string $branch): string
    {
        return "{$repository->url}/compare/".rawurlencode($branch).'?expand=1';
    }

    protected function host(): CodeHost
    {
        return CodeHost::GitHub;
    }

    protected function apiUrl(): string
    {
        return $this->host()->url() === 'https://github.com' ? 'https://api.github.com' : $this->host()->url().'/api/v3';
    }

    /**
     * @return list<BranchPushed|BranchDeleted>
     */
    private function push(Request $request): array
    {
        $branch = $this->branchName((string) $request->input('ref'));

        if ($branch === null) {
            return [];
        }

        if ($request->boolean('deleted')) {
            return [new BranchDeleted($branch)];
        }

        /** @var list<array{message: string}> $commits */
        $commits = $request->input('commits', []);

        return [new BranchPushed(
            $branch,
            count($commits),
            array_column($commits, 'message'),
            CarbonImmutable::parse($request->input('head_commit.timestamp') ?? now()),
        )];
    }

    private function pullRequest(Request $request): PullRequestChanged
    {
        $state = match (true) {
            $request->boolean('pull_request.merged') => PullRequestState::Merged,
            $request->input('pull_request.state') === 'closed' => PullRequestState::Declined,
            $request->boolean('pull_request.draft') => PullRequestState::Draft,
            default => PullRequestState::Open,
        };

        return new PullRequestChanged(
            $request->integer('pull_request.number'),
            (string) $request->input('pull_request.title'),
            (string) $request->input('pull_request.head.ref'),
            (string) $request->input('pull_request.base.ref'),
            $state,
            (string) $request->input('pull_request.user.login'),
            (string) $request->input('pull_request.html_url'),
        );
    }

    /**
     * @return list<PullRequestReviewed>
     */
    private function review(Request $request): array
    {
        $review = match ($request->input('review.state')) {
            'approved' => ReviewStatus::Approved,
            'changes_requested' => ReviewStatus::ChangesRequested,
            default => null,
        };

        if ($request->input('action') !== 'submitted' || $review === null) {
            return [];
        }

        return [new PullRequestReviewed($request->integer('pull_request.number'), $review)];
    }

    /**
     * @return list<ChecksChanged>
     */
    private function checks(Request $request): array
    {
        $status = match ($request->input('action')) {
            'requested', 'in_progress' => CheckStatus::Running,
            'completed' => match ($request->input('workflow_run.conclusion')) {
                'success' => CheckStatus::Passed,
                'failure', 'timed_out' => CheckStatus::Failed,
                default => null,
            },
            default => null,
        };

        return $status === null ? [] : [new ChecksChanged((string) $request->input('workflow_run.head_branch'), $status)];
    }
}
