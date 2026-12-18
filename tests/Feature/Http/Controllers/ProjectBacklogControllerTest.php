<?php

declare(strict_types = 1);

use App\Models\Column;
use App\Models\Issue;
use App\Models\Project;
use App\Models\Sprint;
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
