<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\FindIssueByKey;
use App\Actions\ListProjectPeople;
use App\Enums\ColumnCategory;
use App\Enums\ProjectTemplate;
use App\Enums\SprintStatus;
use App\Http\Resources\EpicResource;
use App\Http\Resources\IssueDetailResource;
use App\Http\Resources\IssueResource;
use App\Models\Column;
use App\Models\Issue;
use App\Models\Project;
use App\Models\Sprint;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProjectBoardController extends Controller
{
    public function show(Request $request, Project $project, FindIssueByKey $findIssue, ListProjectPeople $listPeople): Response
    {
        $sprint = $project->sprints()->where('status', SprintStatus::Active)->first();

        return Inertia::render('projects/board', [
            'project' => $project->only('id', 'name', 'key', 'template'),
            'can' => [
                'contribute' => $request->user()?->can('contribute', $project) ?? false,
                'manage' => $request->user()?->can('manage', $project) ?? false,
            ],
            'columns' => $project->columns()->get()->map(fn(Column $column): array => [
                'id' => $column->id,
                'name' => $column->name,
                'wip_limit' => $column->wip_limit,
                'category' => $column->category,
            ]),
            'issues' => IssueResource::collection(
                $project->issues()
                    ->when($project->template === ProjectTemplate::Scrum, fn(Builder $query): Builder => $query
                        ->whereNotNull('sprint_id')
                        ->where('sprint_id', $sprint?->id))
                    ->with(['pullRequests', 'branches:id'])
                    ->withCount(['attachments' => fn(Builder $query): Builder => $query->whereNull('comment_id')])
                    ->orderBy('position')
                    ->get(),
            )->resolve(),
            'codeHost' => $project->codeHost?->provider,
            'sprint' => $sprint instanceof Sprint ? [
                'id' => $sprint->id,
                'name' => $sprint->name,
                'starts_on' => $sprint->starts_on->toDateString(),
                'ends_on' => $sprint->ends_on->toDateString(),
                'goal' => $sprint->goal,
            ] : null,
            'people' => $listPeople->handle($project),
            'epics' => EpicResource::collection($project->epics()->get())->resolve(),
            'issue' => function () use ($request, $project, $findIssue): ?array {
                $issue = $request->filled('issue') ? $findIssue->handle($project, $request->string('issue')->toString()) : null;

                return $issue instanceof Issue ? IssueDetailResource::make($issue)->resolve($request) : null;
            },
            'categories' => array_map(fn(ColumnCategory $category): array => [
                'value' => $category->value,
                'label' => $category->label(),
            ], ColumnCategory::cases()),
        ]);
    }
}
