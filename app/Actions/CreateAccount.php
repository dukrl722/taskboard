<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Enums\ProjectRole;
use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class CreateAccount
{
    public function __construct(private readonly SyncProjectMemberships $syncMemberships) {}

    /**
     * @param  array{name: string, email: string, role: UserRole, password: string}  $attributes
     * @param  array<int, ProjectRole>  $projects
     */
    public function handle(array $attributes, array $projects): User
    {
        return DB::transaction(function () use ($attributes, $projects): User {
            $user = User::query()->create($attributes);
            $user->markEmailAsVerified();

            if ($user->role === UserRole::Member) {
                $this->syncMemberships->handle($user, $projects);
            }

            return $user;
        });
    }
}
