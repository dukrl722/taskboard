<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Enums\ProjectRole;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class SyncProjectMemberships
{
    /**
     * @param  array<int, ProjectRole>  $roles
     */
    public function handle(User $user, array $roles): void
    {
        DB::transaction(function () use ($user, $roles): void {
            $user->memberships()->whereNotIn('project_id', array_keys($roles))->delete();

            foreach ($roles as $projectId => $role) {
                $user->memberships()->updateOrCreate(['project_id' => $projectId], ['role' => $role]);
            }
        });
    }
}
