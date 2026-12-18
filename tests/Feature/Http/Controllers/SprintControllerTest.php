<?php

declare(strict_types = 1);

use App\Models\Project;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('plans a new sprint', function (): void {
    $project = Project::factory()->create();

    actingAs(User::factory()->create())
        ->post(route('projects.sprints.store', $project))
        ->assertRedirect();

    expect($project->sprints()->sole()->name)->toBe('Sprint 1');
});
