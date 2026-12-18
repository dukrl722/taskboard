<?php

declare(strict_types = 1);

namespace App\Policies;

use App\Enums\ProjectRole;
use App\Models\Project;
use App\Models\User;

class ProjectPolicy
{
    public function view(User $user, Project $project): bool
    {
        return $project->roleFor($user) instanceof ProjectRole;
    }

    public function create(User $user): bool
    {
        return $user->isAdmin();
    }

    public function contribute(User $user, Project $project): bool
    {
        return (bool) $project->roleFor($user)?->canContribute();
    }

    public function manage(User $user, Project $project): bool
    {
        return (bool) $project->roleFor($user)?->canManage();
    }
}
