<?php

declare(strict_types = 1);

use App\Actions\CreateSprint;
use App\Models\Project;
use App\Models\Sprint;
use Carbon\CarbonImmutable;

it('numbers the new sprint after the highest one and starts it three days after the last', function (): void {
    $project = Project::factory()->create();
    Sprint::factory()->for($project)->create(['name' => 'Sprint 14', 'starts_on' => '2026-12-08', 'ends_on' => '2026-12-19']);
    Sprint::factory()->for($project)->create(['name' => 'Sprint 15', 'starts_on' => '2026-12-22', 'ends_on' => '2027-01-08']);

    $sprint = resolve(CreateSprint::class)->handle($project);

    expect($sprint->name)->toBe('Sprint 16')
        ->and($sprint->starts_on->toDateString())->toBe('2027-01-11')
        ->and($sprint->ends_on->toDateString())->toBe('2027-01-22');
});

it('starts the first sprint of a project today', function (): void {
    CarbonImmutable::setTestNow('2026-12-18 10:00');

    $sprint = resolve(CreateSprint::class)->handle(Project::factory()->create());

    expect($sprint->name)->toBe('Sprint 1')
        ->and($sprint->starts_on->toDateString())->toBe('2026-12-18');
});
