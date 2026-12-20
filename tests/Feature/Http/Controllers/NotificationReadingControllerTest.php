<?php

declare(strict_types = 1);

use App\Enums\IssueActivityType;
use App\Models\Issue;
use App\Models\User;
use App\Notifications\IssueActivity;

use function Pest\Laravel\actingAs;

it('marks all of the signed in person notifications as read', function (): void {
    $user = User::factory()->create();
    $other = User::factory()->create();
    $issue = Issue::factory()->create();
    $user->notify(new IssueActivity(IssueActivityType::Assigned, $issue, $other));
    $user->notify(new IssueActivity(IssueActivityType::Commented, $issue, $other, 'Hello'));
    $other->notify(new IssueActivity(IssueActivityType::Assigned, $issue, $user));

    actingAs($user)->post(route('notifications.reading.store'));

    expect($user->unreadNotifications()->count())->toBe(0)
        ->and($other->unreadNotifications()->count())->toBe(1);
});
