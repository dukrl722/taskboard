<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Models\Issue;
use App\Models\Release;
use App\Models\User;

class AddIssuesToRelease
{
    public function __construct(private readonly SyncIssueReleases $syncIssueReleases) {}

    /**
     * @param  list<int>  $issueIds
     */
    public function handle(Release $release, User $user, array $issueIds): int
    {
        $issues = $release->project->issues()
            ->whereKey($issueIds)
            ->whereDoesntHave('releases', fn($query) => $query->whereKey($release->id))
            ->with('releases:id')
            ->get();

        $issues->each(fn(Issue $issue) => $this->syncIssueReleases->handle(
            $issue,
            $user,
            [...$issue->releases->modelKeys(), $release->id],
        ));

        return $issues->count();
    }
}
