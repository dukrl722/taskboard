<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Models\Issue;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class SyncIssueReleases
{
    /**
     * @param  list<int>  $releaseIds
     */
    public function handle(Issue $issue, User $user, array $releaseIds): void
    {
        DB::transaction(function () use ($issue, $user, $releaseIds): void {
            $before = $this->names($issue);
            $issue->releases()->sync($releaseIds);
            $after = $this->names($issue);

            if ($before !== $after) {
                $issue->history()->create([
                    'user_id' => $user->id,
                    'field' => 'releases',
                    'from' => $before,
                    'to' => $after,
                ]);
            }
        });
    }

    private function names(Issue $issue): ?string
    {
        $names = $issue->releases()->pluck('name')->implode(', ');

        return $names === '' ? null : $names;
    }
}
