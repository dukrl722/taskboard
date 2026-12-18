<?php

declare(strict_types = 1);

use App\Models\Issue;
use App\Models\Subtask;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('adds subtasks to the end of the list', function (): void {
    $issue = Issue::factory()->create();
    Subtask::factory()->for($issue)->create(['position' => 4]);

    actingAs(User::factory()->create())
        ->post(route('projects.issues.subtasks.store', [$issue->project, $issue]), ['title' => ' Write tests '])
        ->assertSessionHasNoErrors();

    expect($issue->subtasks()->get()->last())
        ->title->toBe('Write tests')
        ->position->toBe(5);
});

it('marks a subtask done and removes it', function (): void {
    $subtask = Subtask::factory()->create();
    $route = [$subtask->issue->project, $subtask->issue, $subtask];

    actingAs(User::factory()->create())
        ->put(route('projects.issues.subtasks.update', $route), ['done' => true])
        ->assertSessionHasNoErrors();

    expect($subtask->refresh()->done)->toBeTrue();

    actingAs(User::factory()->create())->delete(route('projects.issues.subtasks.destroy', $route));

    expect($subtask->exists())->toBeFalse();
});

it('does not reach a subtask through another issue', function (): void {
    $subtask = Subtask::factory()->create();
    $other = Issue::factory()->for($subtask->issue->column)->create();

    actingAs(User::factory()->create())
        ->delete(route('projects.issues.subtasks.destroy', [$other->project, $other, $subtask]))
        ->assertNotFound();
});
