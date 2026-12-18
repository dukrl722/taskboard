<?php

declare(strict_types = 1);

use App\Actions\StartSprint;
use App\Enums\SprintStatus;
use App\Models\Sprint;
use Illuminate\Validation\ValidationException;

it('starts a sprint', function (): void {
    $sprint = Sprint::factory()->create();

    resolve(StartSprint::class)->handle($sprint);

    expect($sprint->refresh()->status)->toBe(SprintStatus::Active);
});

it('keeps a second sprint from starting while another is active', function (): void {
    $active = Sprint::factory()->active()->create();
    $sprint = Sprint::factory()->for($active->project)->create();

    expect(fn() => resolve(StartSprint::class)->handle($sprint))->toThrow(ValidationException::class)
        ->and($sprint->refresh()->status)->toBe(SprintStatus::Future);
});

it('starts a sprint while another project has an active one', function (): void {
    Sprint::factory()->active()->create();
    $sprint = Sprint::factory()->create();

    resolve(StartSprint::class)->handle($sprint);

    expect($sprint->refresh()->status)->toBe(SprintStatus::Active);
});
