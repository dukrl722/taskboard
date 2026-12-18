<?php

declare(strict_types = 1);

use App\Enums\IssueType;
use App\Models\Column;
use App\Models\Issue;
use App\Models\Sprint;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('creates an issue from the quick add box of a column', function (): void {
    $column = Column::factory()->create();
    $assignee = User::factory()->create();

    actingAs(User::factory()->create())
        ->post(route('projects.issues.store', $column->project), [
            'column_id' => $column->id,
            'title' => 'Order details page',
            'type' => IssueType::Story->value,
            'assignee_id' => $assignee->id,
        ])
        ->assertSessionHasNoErrors();

    expect(Issue::query()->sole())
        ->title->toBe('Order details page')
        ->column_id->toBe($column->id)
        ->type->toBe(IssueType::Story)
        ->assignee_id->toBe($assignee->id);
});

it('rejects a column from another project', function (): void {
    $column = Column::factory()->create();

    actingAs(User::factory()->create())
        ->post(route('projects.issues.store', Column::factory()->create()->project), [
            'column_id' => $column->id,
            'title' => 'Order details page',
            'type' => IssueType::Task->value,
        ])
        ->assertSessionHasErrors('column_id');

    expect(Issue::query()->count())->toBe(0);
});

it('creates an issue inside a sprint', function (): void {
    $sprint = Sprint::factory()->create();
    $column = Column::factory()->for($sprint->project)->create();

    actingAs(User::factory()->create())
        ->post(route('projects.issues.store', $sprint->project), [
            'column_id' => $column->id,
            'title' => 'Order details page',
            'type' => IssueType::Task->value,
            'sprint_id' => $sprint->id,
        ]);

    expect(Issue::query()->sole()->sprint_id)->toBe($sprint->id);
});

it('deletes the selected issues', function (): void {
    $column = Column::factory()->create();
    $issues = Issue::factory()->for($column)->count(2)->create();
    $kept = Issue::factory()->for($column)->create();

    actingAs(User::factory()->create())
        ->delete(route('projects.issues.destroy', $column->project), ['issues' => $issues->modelKeys()])
        ->assertSessionHasNoErrors();

    expect(Issue::query()->pluck('id')->all())->toBe([$kept->id]);
});
