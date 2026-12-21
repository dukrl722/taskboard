<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Models\Issue;
use App\Models\Release;
use App\Models\User;

class RemoveIssueFromRelease
{
    public function __construct(private readonly SyncIssueReleases $syncIssueReleases) {}

    public function handle(Release $release, User $user, Issue $issue): void
    {
        $this->syncIssueReleases->handle(
            $issue,
            $user,
            array_values(array_diff($issue->releases()->pluck('releases.id')->all(), [$release->id])),
        );
    }
}
