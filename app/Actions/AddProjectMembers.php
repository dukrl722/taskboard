<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Enums\ProjectRole;
use App\Enums\UserRole;
use App\Models\Project;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;

class AddProjectMembers
{
    /**
     * @param  list<int>  $userIds
     * @return Collection<int, User>
     */
    public function handle(Project $project, array $userIds, ProjectRole $role): Collection
    {
        $users = User::query()
            ->whereKey($userIds)
            ->where('role', UserRole::Member)
            ->whereDoesntHave('memberships', fn($query) => $query->where('project_id', $project->id))
            ->orderBy('name')
            ->get();

        foreach ($users as $user) {
            $project->memberships()->create(['user_id' => $user->id, 'role' => $role]);
        }

        return $users;
    }
}
