<?php

declare(strict_types = 1);

use App\Actions\UpdateIssue;
use App\Enums\IssueActivityType;
use App\Enums\IssuePriority;
use App\Models\Column;
use App\Models\Issue;
use App\Models\User;
use App\Notifications\IssueActivity;
use Illuminate\Support\Facades\Notification;

it('records who changed each field and how', function (): void {
    $user = User::factory()->create();
    $issue = Issue::factory()->create(['title' => 'Old title', 'priority' => IssuePriority::Medium]);

    resolve(UpdateIssue::class)->handle($issue, $user, ['title' => 'New title', 'priority' => IssuePriority::High]);

    expect($issue->refresh()->title)->toBe('New title')
        ->and($issue->history()->pluck('to', 'field')->all())->toBe(['title' => 'New title', 'priority' => 'High'])
        ->and($issue->history()->pluck('user_id')->unique()->all())->toBe([$user->id]);
});

it('records nothing when the value does not change', function (): void {
    $issue = Issue::factory()->create(['title' => 'Same']);

    resolve(UpdateIssue::class)->handle($issue, User::factory()->create(), ['title' => 'Same']);

    expect($issue->history()->exists())->toBeFalse();
});

it('moves the issue to the bottom of its new column', function (): void {
    $issue = Issue::factory()->create();
    $target = Column::factory()->for($issue->project)->create(['name' => 'Done']);
    $existing = Issue::factory()->for($target)->create(['position' => 1]);

    resolve(UpdateIssue::class)->handle($issue, User::factory()->create(), ['column_id' => $target->id]);

    expect($target->issues()->orderBy('position')->pluck('id')->all())->toBe([$existing->id, $issue->id])
        ->and($issue->history()->sole()->to)->toBe('Done');
});

it('keeps the old and new description out of the history', function (): void {
    $issue = Issue::factory()->create(['description' => 'Before']);

    resolve(UpdateIssue::class)->handle($issue, User::factory()->create(), ['description' => 'After']);

    expect($issue->history()->sole())
        ->field->toBe('description')
        ->from->toBeNull()
        ->to->toBeNull();
});

it('notifies the new assignee', function (): void {
    Notification::fake();
    $issue = Issue::factory()->create();
    $assignee = User::factory()->create();

    resolve(UpdateIssue::class)->handle($issue, User::factory()->create(), ['assignee_id' => $assignee->id]);

    Notification::assertSentTo($assignee, IssueActivity::class, fn(IssueActivity $notification): bool => $notification->type === IssueActivityType::Assigned);
});

it('does not notify people who assign an issue to themselves', function (): void {
    Notification::fake();
    $issue = Issue::factory()->create();
    $user = User::factory()->create();

    resolve(UpdateIssue::class)->handle($issue, $user, ['assignee_id' => $user->id]);

    Notification::assertNothingSent();
});

it('tells the assignee and reporter about a status change', function (): void {
    Notification::fake();
    $assignee = User::factory()->create();
    $reporter = User::factory()->create();
    $issue = Issue::factory()->create(['assignee_id' => $assignee->id, 'reporter_id' => $reporter->id]);
    $target = Column::factory()->for($issue->project)->create();

    resolve(UpdateIssue::class)->handle($issue, User::factory()->create(), ['column_id' => $target->id]);

    Notification::assertSentTo([$assignee, $reporter], IssueActivity::class, fn(IssueActivity $notification): bool => $notification->type === IssueActivityType::StatusChanged
        && $notification->detail === $target->name);
});
