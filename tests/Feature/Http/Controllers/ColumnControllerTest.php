<?php

declare(strict_types = 1);

use App\Enums\ColumnCategory;
use App\Models\Column;
use App\Models\Issue;
use App\Models\Project;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('adds a column to the board', function (): void {
    $project = Project::factory()->create();

    actingAs(User::factory()->admin()->create())
        ->post(route('projects.columns.store', $project), [
            'name' => 'Design',
            'wip_limit' => 3,
            'category' => ColumnCategory::InProgress->value,
        ])
        ->assertSessionHasNoErrors();

    expect($project->columns()->sole())
        ->name->toBe('Design')
        ->wip_limit->toBe(3);
});

it('edits a column', function (): void {
    $column = Column::factory()->create();

    actingAs(User::factory()->admin()->create())
        ->put(route('projects.columns.update', [$column->project, $column]), [
            'name' => 'Ready',
            'wip_limit' => 0,
            'category' => ColumnCategory::Done->value,
        ])
        ->assertSessionHasNoErrors();

    expect($column->refresh())
        ->name->toBe('Ready')
        ->category->toBe(ColumnCategory::Done);
});

it('refuses to delete a column that still has issues', function (): void {
    $column = Column::factory()->create();
    Column::factory()->for($column->project)->create();
    Issue::factory()->for($column)->create();

    actingAs(User::factory()->admin()->create())
        ->delete(route('projects.columns.destroy', [$column->project, $column]))
        ->assertSessionHasErrors('column');

    expect($column->exists())->toBeTrue();
});

it('does not reach a column through another project', function (): void {
    $column = Column::factory()->create();

    actingAs(User::factory()->admin()->create())
        ->delete(route('projects.columns.destroy', [Project::factory()->create(), $column]))
        ->assertNotFound();
});
