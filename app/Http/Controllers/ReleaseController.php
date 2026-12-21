<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\FindIssueByKey;
use App\Actions\ListProjectPeople;
use App\Enums\ColumnCategory;
use App\Enums\SprintStatus;
use App\Http\Requests\StoreReleaseRequest;
use App\Http\Resources\EpicResource;
use App\Http\Resources\IssueDetailResource;
use App\Http\Resources\ReleaseResource;
use App\Models\Column;
use App\Models\Issue;
use App\Models\Project;
use App\Models\Release;
use App\Models\Sprint;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class ReleaseController extends Controller
{
    public function index(Request $request, Project $project): Response
    {
        $releases = $project->releases()
            ->with(['project', 'issues' => fn($query) => $query->with('column')->orderBy('number')])
            ->get()
            ->sortBy(fn(Release $release): array => [
                $release->released_on === null ? 0 : 1,
                $release->released_on === null
                    ? ($release->due_on?->toDateString() ?? '9999-12-31')
                    : -$release->released_on->getTimestamp(),
                $release->name,
            ])
            ->values();

        return Inertia::render('projects/releases', [
            'project' => $project->only('id', 'name', 'key', 'template'),
            'can' => [
                'contribute' => $request->user()?->can('contribute', $project) ?? false,
                'manage' => $request->user()?->can('manage', $project) ?? false,
            ],
            'releases' => ReleaseResource::collection($releases)->resolve(),
            'columns' => $this->columns($project),
        ]);
    }

    public function show(Request $request, Project $project, Release $release, FindIssueByKey $findIssue, ListProjectPeople $listPeople): Response
    {
        $release->load(['project', 'issues' => fn($query) => $query->with('column')->orderBy('number')]);

        return Inertia::render('projects/release', [
            ...$this->shared($request, $project, $findIssue, $listPeople),
            'release' => ReleaseResource::make($release)->resolve(),
            'candidates' => $project->issues()
                ->whereNotIn('id', $release->issues->modelKeys())
                ->orderByDesc('number')
                ->get(['id', 'number', 'title', 'type', 'column_id'])
                ->map(fn(Issue $issue): array => [
                    'id' => $issue->id,
                    'key' => "{$project->key}-{$issue->number}",
                    'title' => $issue->title,
                    'type' => $issue->type,
                    'column_id' => $issue->column_id,
                ]),
        ]);
    }

    public function store(StoreReleaseRequest $request, Project $project): RedirectResponse
    {
        $release = $project->releases()->create($request->toData());

        Inertia::flash('toast', ['type' => 'success', 'message' => __(':name created', ['name' => $release->name])]);

        return back();
    }

    /**
     * @return array<string, mixed>
     */
    private function shared(Request $request, Project $project, FindIssueByKey $findIssue, ListProjectPeople $listPeople): array
    {
        return [
            'project' => $project->only('id', 'name', 'key', 'template'),
            'can' => [
                'contribute' => $request->user()?->can('contribute', $project) ?? false,
                'manage' => $request->user()?->can('manage', $project) ?? false,
            ],
            'columns' => $this->columns($project),
            'sprints' => $project->sprints()
                ->whereNot('status', SprintStatus::Closed)
                ->get()
                ->map(fn(Sprint $sprint): array => $sprint->only('id', 'name', 'status')),
            'people' => $listPeople->handle($project),
            'epics' => EpicResource::collection($project->epics()->get())->resolve(),
            'issue' => function () use ($request, $project, $findIssue): ?array {
                $issue = $request->filled('issue') ? $findIssue->handle($project, $request->string('issue')->toString()) : null;

                return $issue instanceof Issue ? IssueDetailResource::make($issue)->resolve($request) : null;
            },
        ];
    }

    /**
     * @return Collection<int, array{id: int, name: string, category: ColumnCategory}>
     */
    private function columns(Project $project): Collection
    {
        return $project->columns()->get()->map(fn(Column $column): array => [
            'id' => $column->id,
            'name' => $column->name,
            'category' => $column->category,
        ]);
    }
}
