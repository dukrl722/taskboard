<?php

declare(strict_types = 1);

use App\Enums\SprintStatus;
use App\Models\Column;
use App\Models\Issue;
use App\Models\Project;
use App\Models\Sprint;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('moves the selected items into a sprint from the bulk bar', function (): void {
    actingAs(User::factory()->create());
    $project = Project::factory()->create(['key' => 'OPS']);
    $sprint = Sprint::factory()->for($project)->create(['name' => 'Sprint 7']);
    $column = Column::factory()->for($project)->create();
    Issue::factory()->for($column)->create(['number' => 1]);
    Issue::factory()->for($column)->create(['number' => 2]);

    visit(route('projects.backlog.show', $project))
        ->click('@select-OPS-1')
        ->click('@select-OPS-2')
        ->assertSee('2 selected')
        ->select('@bulk-move', (string) $sprint->id)
        ->assertSee('2 items moved to Sprint 7')
        ->assertPresent("[data-test=section-{$sprint->id}] [data-test=row-OPS-1]")
        ->assertNoJavaScriptErrors();

    expect($sprint->issues()->count())->toBe(2);
});

it('starts a sprint and shows it on the board', function (): void {
    actingAs(User::factory()->admin()->create());
    $sprint = Sprint::factory()->create(['name' => 'Sprint 7']);

    visit(route('projects.backlog.show', $sprint->project))
        ->click("@section-action-{$sprint->id}")
        ->assertSee('Sprint started')
        ->click('@tab-board')
        ->assertSee('Sprint 7');

    expect($sprint->refresh()->status)->toBe(SprintStatus::Active);
});
