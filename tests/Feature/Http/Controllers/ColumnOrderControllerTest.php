<?php

declare(strict_types = 1);

use App\Models\Column;
use App\Models\Project;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('saves the new column order', function (): void {
    $project = Project::factory()->create();
    $first = Column::factory()->for($project)->create(['position' => 1]);
    $second = Column::factory()->for($project)->create(['position' => 2]);

    actingAs(User::factory()->admin()->create())
        ->put(route('projects.column-order.update', $project), ['columns' => [$second->id, $first->id]])
        ->assertSessionHasNoErrors();

    expect($project->columns()->pluck('id')->all())->toBe([$second->id, $first->id]);
});

it('rejects an order that does not list exactly the board columns', function (): void {
    $project = Project::factory()->create();
    $column = Column::factory()->for($project)->create();

    actingAs(User::factory()->admin()->create())
        ->put(route('projects.column-order.update', $project), ['columns' => [$column->id, Column::factory()->create()->id]])
        ->assertSessionHasErrors('columns');
});
