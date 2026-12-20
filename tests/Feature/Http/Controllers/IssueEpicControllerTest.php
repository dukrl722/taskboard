<?php

declare(strict_types = 1);

use App\Models\Column;
use App\Models\Epic;
use App\Models\Issue;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('adds the selected issues to an epic and records the change', function (): void {
    $column = Column::factory()->create();
    $issues = Issue::factory()->for($column)->count(2)->create();
    $epic = Epic::factory()->for($column->project)->create();

    actingAs(User::factory()->create())
        ->put(route('projects.issue-epic.update', $column->project), [
            'issues' => $issues->modelKeys(),
            'epic_id' => $epic->id,
        ])
        ->assertSessionHasNoErrors();

    expect(Issue::query()->pluck('epic_id')->unique()->all())->toBe([$epic->id])
        ->and($issues->first()?->history()->sole())
        ->field->toBe('epic_id')
        ->to->toBe($epic->name);
});

it('removes the epic from the selected issues', function (): void {
    $issue = Issue::factory()->create();
    $issue->update(['epic_id' => Epic::factory()->for($issue->project)->create()->id]);

    actingAs(User::factory()->create())
        ->put(route('projects.issue-epic.update', $issue->project), ['issues' => [$issue->id], 'epic_id' => null])
        ->assertSessionHasNoErrors();

    expect($issue->refresh()->epic_id)->toBeNull();
});

it('rejects an epic from another project', function (): void {
    $issue = Issue::factory()->create();

    actingAs(User::factory()->create())
        ->put(route('projects.issue-epic.update', $issue->project), ['issues' => [$issue->id], 'epic_id' => Epic::factory()->create()->id])
        ->assertSessionHasErrors('epic_id');

    expect($issue->refresh()->epic_id)->toBeNull();
});
