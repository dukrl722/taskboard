<?php

declare(strict_types = 1);

use App\Enums\CheckStatus;
use App\Enums\ProjectAccess;
use App\Enums\ProjectTemplate;
use App\Models\Attachment;
use App\Models\Branch;
use App\Models\CodeHostConnection;
use App\Models\Column;
use App\Models\Comment;
use App\Models\Issue;
use App\Models\IssueChange;
use App\Models\Project;
use App\Models\ProjectMember;
use App\Models\PullRequest;
use App\Models\Repository;
use App\Models\Sprint;
use App\Models\Subtask;
use App\Models\User;
use Inertia\Testing\AssertableInertia;
use Symfony\Component\HttpFoundation\Response;

use function Pest\Laravel\actingAs;

it('shows the board columns in order with their issues', function (): void {
    $project = Project::factory()->create(['key' => 'APP', 'template' => ProjectTemplate::Kanban]);
    $second = Column::factory()->for($project)->create(['position' => 2]);
    $first = Column::factory()->for($project)->create(['position' => 1]);
    Issue::factory()->for($first)->create(['number' => 7, 'position' => 2]);
    Issue::factory()->for($first)->create(['number' => 3, 'position' => 1]);
    Column::factory()->create();

    actingAs(User::factory()->create())
        ->get(route('projects.board.show', $project))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->component('projects/board')
            ->where('columns.0.id', $first->id)
            ->where('columns.1.id', $second->id)
            ->has('columns', 2)
            ->where('issues.0.key', 'APP-3')
            ->where('issues.1.key', 'APP-7'));
});

it('shows only the active sprint on a scrum board', function (): void {
    $project = Project::factory()->create(['template' => ProjectTemplate::Scrum]);
    $active = Sprint::factory()->for($project)->active()->create();
    $column = Column::factory()->for($project)->create();
    $inSprint = Issue::factory()->for($column)->for($active)->create();
    Issue::factory()->for($column)->for(Sprint::factory()->for($project))->create();
    Issue::factory()->for($column)->create();

    actingAs(User::factory()->create())
        ->get(route('projects.board.show', $project))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->has('issues', 1)
            ->where('issues.0.id', $inSprint->id)
            ->where('sprint.id', $active->id));
});

it('shows an empty scrum board when no sprint is active', function (): void {
    $project = Project::factory()->create(['template' => ProjectTemplate::Scrum]);
    Issue::factory()->for(Column::factory()->for($project))->create();

    actingAs(User::factory()->create())
        ->get(route('projects.board.show', $project))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->has('issues', 0)
            ->where('sprint', null));
});

it('includes the details of the issue named in the query', function (): void {
    $project = Project::factory()->create(['key' => 'MH']);
    $issue = Issue::factory()->for(Column::factory()->for($project))->create(['number' => 7, 'sprint_id' => null]);
    $user = User::factory()->create();
    $comment = Comment::factory()->for($issue)->for($user)->create();
    IssueChange::factory()->for($issue)->create();
    Subtask::factory()->for($issue)->count(2)->create();
    Attachment::factory()->for($issue)->count(3)->create();
    Attachment::factory()->for($issue)->create(['comment_id' => $comment->id]);
    Attachment::factory()->for($issue)->create(['in_description' => true]);

    actingAs($user)
        ->get(route('projects.board.show', [$project, 'issue' => 'MH-7']))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->where('issue.id', $issue->id)
            ->has('issue.subtasks', 2)
            ->where('issue.comments.0.can_delete', true)
            ->has('issue.comments.0.images', 1)
            ->has('issue.history', 1)
            ->has('issue.description_images', 1)
            ->has('issue.attachments', 3)
            ->where('issues.0.attachments_count', 3));

    actingAs($user)
        ->get(route('projects.board.show', $project))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page->where('issue', null));
});

it('hides the board of a private project from people who were not added', function (): void {
    $project = Project::factory()->create(['access' => ProjectAccess::Private]);

    actingAs(User::factory()->create())
        ->get(route('projects.board.show', $project))
        ->assertStatus(Response::HTTP_FORBIDDEN);
});

it('tells a viewer they can only look', function (): void {
    $viewer = ProjectMember::factory()->viewer()->create();

    actingAs($viewer->user)
        ->get(route('projects.board.show', $viewer->project))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->where('can.contribute', false)
            ->where('can.manage', false));
});

it('marks only the people who work in the project as assignable', function (): void {
    $project = Project::factory()->create(['access' => ProjectAccess::Private, 'lead_id' => null]);
    $member = ProjectMember::factory()->for($project)->create();
    $viewer = ProjectMember::factory()->viewer()->for($project)->create();
    $outsider = User::factory()->create();

    actingAs(User::factory()->admin()->create())
        ->get(route('projects.board.show', $project))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->where('people', function (mixed $people) use ($member, $viewer, $outsider): bool {
                $assignable = collect($people)->pluck('assignable', 'id');

                return $assignable[$member->user_id] === true
                    && $assignable[$viewer->user_id] === false
                    && $assignable[$outsider->id] === false;
            }));
});

it('shows the branches and pull requests linked to the issues', function (): void {
    $project = Project::factory()->create(['key' => 'MH']);
    $issue = Issue::factory()->for(Column::factory()->for($project))->create(['number' => 7, 'sprint_id' => null]);
    $repository = Repository::factory()->for(CodeHostConnection::factory()->gitLab()->for($project), 'connection')->create(['full_name' => 'acme/app']);
    $branch = Branch::factory()->for($repository)->create(['name' => 'feature/mh-7-login']);
    $pullRequest = PullRequest::factory()->for($repository)->create(['number' => 12, 'source_branch' => 'feature/mh-7-login', 'checks' => CheckStatus::Failed]);
    $issue->branches()->attach($branch);
    $issue->pullRequests()->attach($pullRequest);

    actingAs(User::factory()->create())
        ->get(route('projects.board.show', [$project, 'issue' => 'MH-7']))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->where('codeHost', 'gitlab')
            ->where('issues.0.development.number', 12)
            ->where('issues.0.development.checks', 'failed')
            ->where('issues.0.development.branches', 1)
            ->where('issue.development.provider', 'gitlab')
            ->where('issue.development.pull_requests.0.number', 12)
            ->where('issue.development.branches.0.name', 'feature/mh-7-login')
            ->where('issue.development.branches.0.new_pull_request_url', fn(string $url): bool => str_contains($url, '/-/merge_requests/new')));
});
