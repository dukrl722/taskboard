<?php

declare(strict_types = 1);

use App\Enums\IssueActivityType;
use App\Models\Issue;
use App\Models\User;
use App\Notifications\IssueActivity;

use function Pest\Laravel\actingAs;

it('marks a notification as read and opens its issue', function (): void {
    $issue = Issue::factory()->create();
    $user = User::factory()->create();
    $user->notify(new IssueActivity(IssueActivityType::Assigned, $issue, User::factory()->create()));
    $notification = $user->notifications()->sole();

    actingAs($user)
        ->patch(route('notifications.update', $notification->id))
        ->assertRedirect(route('projects.board.show', ['project' => $issue->project, 'issue' => "{$issue->project->key}-{$issue->number}"]));

    expect($notification->refresh()->read_at)->not->toBeNull();
});

it('keeps people away from notifications of someone else', function (): void {
    $owner = User::factory()->create();
    $owner->notify(new IssueActivity(IssueActivityType::Assigned, Issue::factory()->create(), User::factory()->create()));

    actingAs(User::factory()->create())
        ->patch(route('notifications.update', $owner->notifications()->sole()->id))
        ->assertNotFound();

    expect($owner->unreadNotifications()->count())->toBe(1);
});
