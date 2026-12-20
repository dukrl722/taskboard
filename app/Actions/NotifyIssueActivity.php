<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Enums\IssueActivityType;
use App\Models\Issue;
use App\Models\User;
use App\Notifications\IssueActivity;
use Illuminate\Support\Facades\Notification;

class NotifyIssueActivity
{
    /**
     * @param  iterable<User|null>  $recipients
     */
    public function handle(Issue $issue, User $actor, IssueActivityType $type, iterable $recipients, ?string $detail = null): void
    {
        $users = collect($recipients)
            ->filter(fn(?User $user): bool => $user instanceof User && ! $user->is($actor) && $user->can('view', $issue->project))
            ->unique('id')
            ->values();

        if ($users->isNotEmpty()) {
            Notification::send($users, new IssueActivity($type, $issue, $actor, $detail));
        }
    }
}
