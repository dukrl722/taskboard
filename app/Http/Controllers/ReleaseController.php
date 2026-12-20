<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\FindIssueByKey;
use App\Actions\ListProjectPeople;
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
use Inertia\Inertia;
use Inertia\Response;

class ReleaseController extends Controller
{
    public function index(Request $request, Project $project, FindIssueByKey $findIssue, ListProjectPeople $listPeople): Response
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
            'columns' => $project->columns()->get()->map(fn(Column $column): array => [
                'id' => $column->id,
                'name' => $column->name,
                'category' => $column->category,
            ]),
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
        ]);
    }

    public function store(StoreReleaseRequest $request, Project $project): RedirectResponse
    {
        $release = $project->releases()->create($request->toData());

        Inertia::flash('toast', ['type' => 'success', 'message' => __(':name created', ['name' => $release->name])]);

        return back();
    }
}
