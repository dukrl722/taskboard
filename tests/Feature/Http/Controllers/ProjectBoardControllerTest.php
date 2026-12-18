<?php

declare(strict_types = 1);

use App\Models\Column;
use App\Models\Issue;
use App\Models\Project;
use App\Models\User;
use Inertia\Testing\AssertableInertia;

use function Pest\Laravel\actingAs;

it('shows the board columns in order with their issues', function (): void {
    $project = Project::factory()->create(['key' => 'APP']);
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
