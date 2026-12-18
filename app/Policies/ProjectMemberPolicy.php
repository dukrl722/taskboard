<?php

declare(strict_types = 1);

namespace App\Policies;

use App\Models\ProjectMember;
use App\Models\User;

class ProjectMemberPolicy
{
    public function update(User $user, ProjectMember $member): bool
    {
        return $this->canChange($user, $member);
    }

    public function delete(User $user, ProjectMember $member): bool
    {
        return $this->canChange($user, $member);
    }

    private function canChange(User $user, ProjectMember $member): bool
    {
        return $user->isAdmin() || ($member->user_id !== $user->id && $user->can('manage', $member->project));
    }
}
