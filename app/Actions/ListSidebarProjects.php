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
     * @param  list<int>  $recentIds
     * @return array{starred: Collection<int, array{id: int, name: string, key: string, color: string}>, recent: Collection<int, array{id: int, name: string, key: string, color: string}>}
     */
    public function handle(User $user, array $recentIds): array
    {
        $projects = Project::query()
            ->visibleTo($user)
            ->where(fn(Builder $query): Builder => $query
                ->whereHas('starredBy', fn(Builder $query): Builder => $query->whereKey($user->id))
                ->orWhereIn('id', $recentIds))
            ->withExists(['starredBy as starred' => fn(Builder $query): Builder => $query->whereKey($user->id)])
            ->orderBy('name')
            ->get(['id', 'name', 'key', 'color']);

        $item = fn(Project $project): array => $project->only('id', 'name', 'key', 'color');

        return [
            'starred' => $projects->filter(fn(Project $project): bool => (bool) $project->getAttribute('starred'))->map($item)->values(),
            'recent' => $projects
                ->reject(fn(Project $project): bool => (bool) $project->getAttribute('starred'))
                ->sortBy(fn(Project $project): int|false => array_search($project->id, $recentIds, true))
                ->take(self::RECENT_LIMIT)
                ->map($item)
                ->values(),
        ];
    }
}
