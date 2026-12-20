<?php

declare(strict_types = 1);

use App\Enums\IssueActivityType;
use App\Models\Column;
use App\Models\Epic;
use App\Models\Issue;
use App\Models\User;
use App\Notifications\IssueActivity;
use Illuminate\Support\Facades\Notification;

use function Pest\Laravel\actingAs;

it('moves an issue to another column and swimlane', function (): void {
    $issue = Issue::factory()->create();
    $target = Column::factory()->for($issue->project)->create();
    $next = Issue::factory()->for($target)->create();
    $assignee = User::factory()->create();

    actingAs(User::factory()->create())
        ->put(route('projects.issues.placement.update', [$issue->project, $issue]), [
            'column_id' => $target->id,
            'before_id' => $next->id,
            'assignee_id' => $assignee->id,
        ])
        ->assertSessionHasNoErrors();

    expect($issue->refresh())
        ->column_id->toBe($target->id)
        ->assignee_id->toBe($assignee->id);
});

it('moves an issue into the epic of its swimlane', function (): void {
    $issue = Issue::factory()->create();
    $epic = Epic::factory()->for($issue->project)->create();

    actingAs(User::factory()->create())
        ->put(route('projects.issues.placement.update', [$issue->project, $issue]), [
            'column_id' => $issue->column_id,
            'epic_id' => $epic->id,
        ])
        ->assertSessionHasNoErrors();

    expect($issue->refresh()->epic_id)->toBe($epic->id)
        ->and($issue->history()->sole()->field)->toBe('epic_id');
});

it('keeps the assignee when the issue moves without a swimlane', function (): void {
    $assignee = User::factory()->create();
    $issue = Issue::factory()->create(['assignee_id' => $assignee->id]);
    $target = Column::factory()->for($issue->project)->create();

    actingAs(User::factory()->create())
        ->put(route('projects.issues.placement.update', [$issue->project, $issue]), ['column_id' => $target->id]);

    expect($issue->refresh()->assignee_id)->toBe($assignee->id);
});

it('rejects a column from another project', function (): void {
    $issue = Issue::factory()->create();

    actingAs(User::factory()->create())
        ->put(route('projects.issues.placement.update', [$issue->project, $issue]), [
            'column_id' => Column::factory()->create()->id,
        ])
        ->assertSessionHasErrors('column_id');
});

it('notifies the new assignee and the reporter when a card moves to another swimlane and column', function (): void {
    Notification::fake();
    $reporter = User::factory()->create();
    $issue = Issue::factory()->create(['reporter_id' => $reporter->id]);
    $target = Column::factory()->for($issue->project)->create();
    $assignee = User::factory()->create();

    actingAs(User::factory()->create())
        ->put(route('projects.issues.placement.update', [$issue->project, $issue]), [
            'column_id' => $target->id,
            'assignee_id' => $assignee->id,
        ]);

    Notification::assertSentTo($assignee, IssueActivity::class, fn(IssueActivity $notification): bool => $notification->type === IssueActivityType::Assigned);
    Notification::assertSentTo($reporter, IssueActivity::class, fn(IssueActivity $notification): bool => $notification->type === IssueActivityType::StatusChanged);
});

it('sends nothing when a card only changes place in its column', function (): void {
    Notification::fake();
    $issue = Issue::factory()->create(['assignee_id' => User::factory()->create()->id]);

    actingAs(User::factory()->create())
        ->put(route('projects.issues.placement.update', [$issue->project, $issue]), ['column_id' => $issue->column_id]);

    Notification::assertNothingSent();
});
