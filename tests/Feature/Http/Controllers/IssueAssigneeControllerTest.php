<?php

declare(strict_types = 1);

use App\Enums\ProjectAccess;
use App\Models\Column;
use App\Models\Issue;
use App\Models\Project;
use App\Models\ProjectMember;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('assigns the selected issues to someone', function (): void {
    $issue = Issue::factory()->create();
    $assignee = User::factory()->create();

    actingAs(User::factory()->create())
        ->put(route('projects.issue-assignee.update', $issue->project), [
            'issues' => [$issue->id],
            'assignee_id' => $assignee->id,
        ])
        ->assertSessionHasNoErrors();

    expect($issue->refresh()->assignee_id)->toBe($assignee->id);
});

it('unassigns the selected issues', function (): void {
    $issue = Issue::factory()->create(['assignee_id' => User::factory()->create()->id]);

    actingAs(User::factory()->create())
        ->put(route('projects.issue-assignee.update', $issue->project), [
            'issues' => [$issue->id],
            'assignee_id' => null,
        ]);

    expect($issue->refresh()->assignee_id)->toBeNull();
});

it('refuses to assign someone who only views the project', function (): void {
    $issue = Issue::factory()->create();
    $viewer = ProjectMember::factory()->viewer()->for($issue->project)->create();

    actingAs(User::factory()->admin()->create())
        ->put(route('projects.issue-assignee.update', $issue->project), [
            'issues' => [$issue->id],
            'assignee_id' => $viewer->user_id,
        ])
        ->assertSessionHasErrors('assignee_id');
});

it('refuses to assign someone without access to a private project', function (): void {
    $issue = Issue::factory()->for(Column::factory()->for(Project::factory()->state(['access' => ProjectAccess::Private])))->create();

    actingAs(User::factory()->admin()->create())
        ->put(route('projects.issue-assignee.update', $issue->project), [
            'issues' => [$issue->id],
            'assignee_id' => User::factory()->create()->id,
        ])
        ->assertSessionHasErrors('assignee_id');
});
