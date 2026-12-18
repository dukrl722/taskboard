<?php

declare(strict_types = 1);

use App\Actions\CompleteSprint;
use App\Enums\SprintStatus;
use App\Models\Column;
use App\Models\Issue;
use App\Models\Sprint;

it('moves the open issues to the next sprint and closes the sprint', function (): void {
    $sprint = Sprint::factory()->active()->create(['starts_on' => '2026-12-08']);
    $later = Sprint::factory()->for($sprint->project)->create(['starts_on' => '2027-01-11']);
    $next = Sprint::factory()->for($sprint->project)->create(['starts_on' => '2026-12-22']);
    $todo = Column::factory()->for($sprint->project)->create();
    $done = Column::factory()->for($sprint->project)->done()->create();
    $open = Issue::factory()->for($todo)->for($sprint)->create();
    $finished = Issue::factory()->for($done)->for($sprint)->create();

    $result = resolve(CompleteSprint::class)->handle($sprint);

    expect($result['moved'])->toBe(1)
        ->and($result['to']?->id)->toBe($next->id)
        ->and($open->refresh()->sprint_id)->toBe($next->id)
        ->and($finished->refresh()->sprint_id)->toBe($sprint->id)
        ->and($sprint->refresh()->status)->toBe(SprintStatus::Closed)
        ->and($later->refresh()->status)->toBe(SprintStatus::Future);
});

it('sends the open issues to the backlog when no sprint is planned', function (): void {
    $sprint = Sprint::factory()->active()->create();
    $open = Issue::factory()->for(Column::factory()->for($sprint->project))->for($sprint)->create();

    $result = resolve(CompleteSprint::class)->handle($sprint);

    expect($result['to'])->toBeNull()
        ->and($open->refresh()->sprint_id)->toBeNull();
});
