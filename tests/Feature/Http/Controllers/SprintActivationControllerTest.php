<?php

declare(strict_types = 1);

use App\Enums\SprintStatus;
use App\Models\Sprint;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('starts a sprint', function (): void {
    $sprint = Sprint::factory()->create();

    actingAs(User::factory()->admin()->create())
        ->post(route('projects.sprints.activation.store', [$sprint->project, $sprint]))
        ->assertSessionHasNoErrors();

    expect($sprint->refresh()->status)->toBe(SprintStatus::Active);
});

it('reports the sprint that is still active', function (): void {
    $active = Sprint::factory()->active()->create();
    $sprint = Sprint::factory()->for($active->project)->create();

    actingAs(User::factory()->admin()->create())
        ->post(route('projects.sprints.activation.store', [$sprint->project, $sprint]))
        ->assertSessionHasErrors('sprint');
});

it('does not reach a sprint through another project', function (): void {
    $sprint = Sprint::factory()->create();

    actingAs(User::factory()->admin()->create())
        ->post(route('projects.sprints.activation.store', [Sprint::factory()->create()->project, $sprint]))
        ->assertNotFound();
});
