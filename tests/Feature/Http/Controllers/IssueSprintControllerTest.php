<?php

declare(strict_types = 1);

use App\Models\Column;
use App\Models\Issue;
use App\Models\Sprint;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('moves the selected issues into a sprint', function (): void {
    $sprint = Sprint::factory()->create();
    $issues = Issue::factory()->for(Column::factory()->for($sprint->project))->count(2)->create();

    actingAs(User::factory()->create())
        ->put(route('projects.issue-sprint.update', $sprint->project), [
            'issues' => $issues->modelKeys(),
            'sprint_id' => $sprint->id,
        ])
        ->assertSessionHasNoErrors();

    expect($sprint->issues()->count())->toBe(2);
});

it('rejects issues from another project', function (): void {
    $sprint = Sprint::factory()->create();

    actingAs(User::factory()->create())
        ->put(route('projects.issue-sprint.update', $sprint->project), [
            'issues' => [Issue::factory()->create()->id],
            'sprint_id' => $sprint->id,
        ])
        ->assertSessionHasErrors('issues.0');
});

it('rejects a sprint that is already closed', function (): void {
    $sprint = Sprint::factory()->closed()->create();
    $issue = Issue::factory()->for(Column::factory()->for($sprint->project))->create();

    actingAs(User::factory()->create())
        ->put(route('projects.issue-sprint.update', $sprint->project), [
            'issues' => [$issue->id],
            'sprint_id' => $sprint->id,
        ])
        ->assertSessionHasErrors('sprint_id');
});
