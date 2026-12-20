<?php

declare(strict_types = 1);

use App\Actions\CreateIssue;
use App\Enums\IssueActivityType;
use App\Enums\IssueType;
use App\Models\Column;
use App\Models\Issue;
use App\Models\User;
use App\Notifications\IssueActivity;
use Illuminate\Support\Facades\Notification;

it('numbers issues in sequence within their project', function (): void {
    $column = Column::factory()->create();
    $reporter = User::factory()->create();
    $create = resolve(CreateIssue::class);

    $first = $create->handle($column, $reporter, ['title' => 'First', 'type' => IssueType::Task, 'assignee_id' => null, 'sprint_id' => null]);
    $second = $create->handle($column, $reporter, ['title' => 'Second', 'type' => IssueType::Bug, 'assignee_id' => null, 'sprint_id' => null]);
    $elsewhere = $create->handle(Column::factory()->create(), $reporter, ['title' => 'Other project', 'type' => IssueType::Task, 'assignee_id' => null, 'sprint_id' => null]);

    expect([$first->number, $second->number, $elsewhere->number])->toBe([1, 2, 1])
        ->and($second->reporter_id)->toBe($reporter->id);
});

it('adds the new issue to the bottom of its column', function (): void {
    $column = Column::factory()->create();
    Issue::factory()->for($column)->create(['position' => 7]);

    $issue = resolve(CreateIssue::class)->handle($column, User::factory()->create(), [
        'title' => 'New',
        'type' => IssueType::Story,
        'assignee_id' => null,
        'sprint_id' => null,
    ]);

    expect($issue->position)->toBe(8);
});

it('creates the subtasks in order and keeps the chosen reporter', function (): void {
    $reporter = User::factory()->create();

    $issue = resolve(CreateIssue::class)->handle(Column::factory()->create(), User::factory()->create(), [
        'title' => 'New',
        'type' => IssueType::Story,
        'assignee_id' => null,
        'sprint_id' => null,
        'reporter_id' => $reporter->id,
        'subtasks' => ['Design', 'Build'],
    ]);

    expect($issue->subtasks()->pluck('title')->all())->toBe(['Design', 'Build'])
        ->and($issue->reporter_id)->toBe($reporter->id);
});

it('records the column the issue starts in', function (): void {
    $column = Column::factory()->create();

    $issue = resolve(CreateIssue::class)->handle($column, User::factory()->create(), [
        'title' => 'New',
        'type' => IssueType::Task,
        'assignee_id' => null,
        'sprint_id' => null,
    ]);

    expect($issue->transitions()->get(['from_column_id', 'column_id'])->toArray())->toBe([
        ['from_column_id' => null, 'column_id' => $column->id],
    ]);
});

it('notifies the person the new issue is assigned to', function (): void {
    Notification::fake();
    $assignee = User::factory()->create();

    resolve(CreateIssue::class)->handle(Column::factory()->create(), User::factory()->create(), [
        'title' => 'Assigned',
        'type' => IssueType::Task,
        'assignee_id' => $assignee->id,
        'sprint_id' => null,
    ]);

    Notification::assertSentTo($assignee, IssueActivity::class, fn(IssueActivity $notification): bool => $notification->type === IssueActivityType::Assigned);
});
