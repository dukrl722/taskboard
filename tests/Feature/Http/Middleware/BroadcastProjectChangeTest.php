<?php

declare(strict_types = 1);

use App\Events\ProjectBoardChanged;
use App\Models\Column;
use App\Models\Issue;
use App\Models\User;
use Illuminate\Support\Facades\Event;

use function Pest\Laravel\actingAs;

beforeEach(function (): void {
    Event::fake([ProjectBoardChanged::class]);
});

it('tells the project channel when a change is saved', function (): void {
    $column = Column::factory()->create();
    $target = Column::factory()->for($column->project)->create();
    $issue = Issue::factory()->for($column)->create();

    actingAs(User::factory()->create())
        ->put(route('projects.issue-status.update', $column->project), [
            'issues' => [$issue->id],
            'column_id' => $target->id,
        ])
        ->assertSessionHasNoErrors();

    Event::assertDispatched(ProjectBoardChanged::class, fn(ProjectBoardChanged $event): bool => $event->project->is($column->project));
});

it('stays quiet when the change is rejected', function (): void {
    $column = Column::factory()->create();
    $issue = Issue::factory()->for($column)->create();

    actingAs(User::factory()->create())
        ->put(route('projects.issue-status.update', $column->project), [
            'issues' => [$issue->id],
            'column_id' => Column::factory()->create()->id,
        ])
        ->assertSessionHasErrors('column_id');

    Event::assertNotDispatched(ProjectBoardChanged::class);
});

it('stays quiet when the board is only read', function (): void {
    $column = Column::factory()->create();

    actingAs(User::factory()->create())
        ->get(route('projects.board.show', $column->project))
        ->assertOk();

    Event::assertNotDispatched(ProjectBoardChanged::class);
});
