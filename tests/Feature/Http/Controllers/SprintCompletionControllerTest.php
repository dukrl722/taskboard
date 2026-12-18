<?php

declare(strict_types = 1);

use App\Enums\SprintStatus;
use App\Models\Sprint;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('completes the active sprint', function (): void {
    $sprint = Sprint::factory()->active()->create();

    actingAs(User::factory()->admin()->create())
        ->post(route('projects.sprints.completion.store', [$sprint->project, $sprint]))
        ->assertSessionHasNoErrors();

    expect($sprint->refresh()->status)->toBe(SprintStatus::Closed);
});

it('only completes an active sprint', function (): void {
    $sprint = Sprint::factory()->create();

    actingAs(User::factory()->admin()->create())
        ->post(route('projects.sprints.completion.store', [$sprint->project, $sprint]))
        ->assertSessionHasErrors('sprint');

    expect($sprint->refresh()->status)->toBe(SprintStatus::Future);
});
