<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Models\Project;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

class ListSidebarProjects
{
    private const int RECENT_LIMIT = 3;

    /**
     * @return array{starred: Collection<int, array{id: int, name: string, key: string, color: string}>, recent: Collection<int, array{id: int, name: string, key: string, color: string}>}
     */
    public function handle(User $user): array
    {
        $item = fn(Project $project): array => $project->only('id', 'name', 'key', 'color');

        $starred = Project::query()
            ->visibleTo($user)
            ->whereHas('starredBy', fn(Builder $query): Builder => $query->whereKey($user->id))
            ->orderBy('name')
            ->get(['id', 'name', 'key', 'color']);

        $recent = $user->visitedProjects()
            ->visibleTo($user)
            ->whereKeyNot($starred->modelKeys())
            ->orderByPivot('visited_at', 'desc')
            ->take(self::RECENT_LIMIT)
            ->get(['projects.id', 'projects.name', 'projects.key', 'projects.color']);

        return [
            'starred' => $starred->map($item)->values(),
            'recent' => $recent->map($item)->values(),
        ];
    }
}
