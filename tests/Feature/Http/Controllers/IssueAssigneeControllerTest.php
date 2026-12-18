<?php

declare(strict_types = 1);

use App\Models\Issue;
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
