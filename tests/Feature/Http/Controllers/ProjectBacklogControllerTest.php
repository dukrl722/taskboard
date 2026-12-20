<?php

declare(strict_types = 1);

use App\Models\Column;
use App\Models\Comment;
use App\Models\Epic;
use App\Models\Issue;
use App\Models\IssueChange;
use App\Models\Project;
use App\Models\Sprint;
use App\Models\Subtask;
use App\Models\User;
use Inertia\Testing\AssertableInertia;

use function Pest\Laravel\actingAs;

it('lists the open sprints in order and the issues by rank', function (): void {
    $project = Project::factory()->create();
    $later = Sprint::factory()->for($project)->create(['starts_on' => '2027-01-11']);
    $active = Sprint::factory()->for($project)->active()->create(['starts_on' => '2026-12-08']);
    Sprint::factory()->for($project)->closed()->create();
    $column = Column::factory()->for($project)->create();
    $second = Issue::factory()->for($column)->for($active)->create(['rank' => 2]);
    $first = Issue::factory()->for($column)->create(['rank' => 1]);

    actingAs(User::factory()->create())
        ->get(route('projects.backlog.show', $project))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->component('projects/backlog')
            ->has('sprints', 2)
            ->where('sprints.0.id', $active->id)
            ->where('sprints.1.id', $later->id)
            ->where('issues.0.id', $first->id)
            ->where('issues.0.sprint_id', null)
            ->where('issues.1.sprint_id', $active->id)
            ->where('issues.1.id', $second->id));
});

it('lists the epics of the project with the epic of each issue', function (): void {
    $project = Project::factory()->create();
    $epic = Epic::factory()->for($project)->create();
    Epic::factory()->create();
    $issue = Issue::factory()->for(Column::factory()->for($project))->create(['epic_id' => $epic->id]);

    actingAs(User::factory()->create())
        ->get(route('projects.backlog.show', $project))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->has('epics', 1)
            ->where('epics.0.id', $epic->id)
            ->where('epics.0.color', $epic->color->value)
            ->where('issues.0.id', $issue->id)
            ->where('issues.0.epic_id', $epic->id));
});

it('includes the details of the issue named in the query', function (): void {
    $project = Project::factory()->create(['key' => 'MH']);
    $issue = Issue::factory()->for(Column::factory()->for($project))->create(['number' => 7, 'sprint_id' => null]);
    $user = User::factory()->create();
    Comment::factory()->for($issue)->for($user)->create();
    IssueChange::factory()->for($issue)->create();
    Subtask::factory()->for($issue)->count(2)->create();

    actingAs($user)
        ->get(route('projects.backlog.show', [$project, 'issue' => 'MH-7']))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->where('issue.id', $issue->id)
            ->has('issue.subtasks', 2)
            ->where('issue.comments.0.can_delete', true)
            ->has('issue.history', 1));

    actingAs($user)
        ->get(route('projects.backlog.show', $project))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page->where('issue', null));
});
