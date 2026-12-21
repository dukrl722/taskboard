<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Models\Project;
use App\Models\User;
use Illuminate\Support\Collection;

class ListProjectPeople
{
    /**
     * @return Collection<int, array{id: int, name: string, avatar_url: string|null, assignable: bool, mentionable: bool}>
     */
    public function handle(Project $project): Collection
    {
        $assignable = User::query()->canContributeTo($project)->pluck('id');
        $mentionable = User::query()->canView($project)->pluck('id');

        return User::query()->orderBy('name')->get(['id', 'name', 'avatar_path'])->map(fn(User $user): array => [
            'id' => $user->id,
            'name' => $user->name,
            'avatar_url' => $user->avatar_url,
            'assignable' => $assignable->contains($user->id),
            'mentionable' => $mentionable->contains($user->id),
        ]);
    }
}
