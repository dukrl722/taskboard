<?php

declare(strict_types = 1);

use App\Enums\IssueType;
use App\Models\Column;
use App\Models\Issue;
use App\Models\ProjectMember;
use App\Models\Sprint;
use App\Models\User;
use Symfony\Component\HttpFoundation\Response;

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

    actingAs(User::factory()->admin()->create())
        ->delete(route('projects.issues.destroy', $column->project), ['issues' => $issues->modelKeys()])
        ->assertSessionHasNoErrors();

    expect(Issue::query()->pluck('id')->all())->toBe([$kept->id]);
});

it('updates a field of an issue and records the change', function (): void {
    $issue = Issue::factory()->create(['points' => 3]);
    $user = User::factory()->create();

    actingAs($user)
        ->patch(route('projects.issues.update', [$issue->project, $issue]), ['points' => 5, 'labels' => [' API ', 'api']])
        ->assertSessionHasErrors('labels.0');

    actingAs($user)
        ->patch(route('projects.issues.update', [$issue->project, $issue]), ['points' => 5, 'labels' => [' API ']])
        ->assertSessionHasNoErrors();

    expect($issue->refresh())
        ->points->toBe(5)
        ->labels->toBe(['api'])
        ->and($issue->history()->pluck('field')->all())->toBe(['points', 'labels']);
});

it('refuses to move an issue into a closed sprint', function (): void {
    $issue = Issue::factory()->create();
    $closed = Sprint::factory()->for($issue->project)->closed()->create();

    actingAs(User::factory()->create())
        ->patch(route('projects.issues.update', [$issue->project, $issue]), ['sprint_id' => $closed->id])
        ->assertSessionHasErrors('sprint_id');
});

it('does not update an issue through another project', function (): void {
    $issue = Issue::factory()->create();

    actingAs(User::factory()->create())
        ->patch(route('projects.issues.update', [Column::factory()->create()->project, $issue]), ['title' => 'Hijacked'])
        ->assertNotFound();
});

it('does not let a viewer create issues', function (): void {
    $column = Column::factory()->create();
    $viewer = ProjectMember::factory()->viewer()->for($column->project)->create();

    actingAs($viewer->user)
        ->post(route('projects.issues.store', $column->project), ['column_id' => $column->id, 'title' => 'Blocked', 'type' => IssueType::Task->value])
        ->assertStatus(Response::HTTP_FORBIDDEN);
});
