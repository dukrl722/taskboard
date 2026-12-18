<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\CodeHosts\CodeHostException;
use App\CodeHosts\RemoteRepository;
use App\Enums\CodeHost;
use App\Models\Branch;
use App\Models\CodeHostConnection;
use App\Models\Column;
use App\Models\Project;
use App\Models\PullRequest;
use App\Models\Repository;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Inertia\Inertia;
use Inertia\Response;

class ProjectIntegrationController extends Controller
{
    public function show(Project $project): Response
    {
        $connection = $project->codeHost;
        $repositories = $connection instanceof CodeHostConnection ? $connection->repositories()->get() : new Collection();
        $ids = $repositories->modelKeys();
        /** @var list<string> $linked */
        $linked = $repositories->pluck('full_name')->all();

        return Inertia::render('projects/integration', [
            'project' => $project->only('id', 'name', 'key'),
            'codeHosts' => array_map(fn(CodeHost $codeHost): array => [
                'value' => $codeHost->value,
                'label' => $codeHost->label(),
                'server' => $codeHost->server(),
                'configured' => $codeHost->isConfigured(),
            ], CodeHost::cases()),
            'connection' => $connection instanceof CodeHostConnection ? [
                'provider' => $connection->provider,
                'server' => $connection->provider->server(),
                'account' => $connection->account,
                'connected_at' => $connection->created_at?->toIso8601String(),
                'opened_column_id' => $connection->opened_column_id,
                'merged_column_id' => $connection->merged_column_id,
            ] : null,
            'repositories' => $repositories->map(fn(Repository $repository): array => [
                'id' => $repository->id,
                'full_name' => $repository->full_name,
                'url' => $repository->url,
            ]),
            'available' => Inertia::defer(fn(): array => $connection instanceof CodeHostConnection ? $this->available($connection, $linked) : []),
            'columns' => $project->columns()->get()->map(fn(Column $column): array => $column->only('id', 'name')),
            'updates' => PullRequest::query()->whereIn('repository_id', $ids)->with('repository')->latest('updated_at')->limit(5)->get()
                ->map(fn(PullRequest $pullRequest): array => [
                    'key' => "pr-{$pullRequest->id}",
                    'kind' => $pullRequest->state,
                    'title' => $pullRequest->title,
                    'number' => $pullRequest->number,
                    'repository' => $pullRequest->repository->full_name,
                    'at' => $pullRequest->updated_at?->toIso8601String(),
                ])
                ->concat(Branch::query()->whereIn('repository_id', $ids)->with('repository')->latest('updated_at')->limit(5)->get()
                    ->map(fn(Branch $branch): array => [
                        'key' => "branch-{$branch->id}",
                        'kind' => 'branch',
                        'title' => $branch->name,
                        'number' => $branch->commits_count,
                        'repository' => $branch->repository->full_name,
                        'at' => $branch->updated_at?->toIso8601String(),
                    ]))
                ->sortByDesc('at')
                ->take(5)
                ->values(),
        ]);
    }

    /**
     * @param  list<string>  $linked
     * @return list<string>
     */
    private function available(CodeHostConnection $connection, array $linked): array
    {
        try {
            $remote = $connection->provider->driver()->repositories($connection);
        } catch (RequestException|ConnectionException|CodeHostException $exception) {
            report($exception);

            return [];
        }

        return array_values(array_diff(array_map(fn(RemoteRepository $repository): string => $repository->fullName, $remote), $linked));
    }
}
