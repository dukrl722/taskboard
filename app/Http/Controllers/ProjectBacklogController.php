<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\FindIssueByKey;
use App\Enums\SprintStatus;
use App\Http\Resources\IssueDetailResource;
use App\Http\Resources\IssueResource;
use App\Models\Column;
use App\Models\Issue;
use App\Models\Project;
use App\Models\Sprint;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProjectBacklogController extends Controller
{
    public function show(Request $request, Project $project, FindIssueByKey $findIssue): Response
    {
        return Inertia::render('projects/backlog', [
            'project' => $project->only('id', 'name', 'key', 'template'),
            'can' => [
                'contribute' => $request->user()?->can('contribute', $project) ?? false,
                'manage' => $request->user()?->can('manage', $project) ?? false,
            ],
            'sprints' => $project->sprints()
                ->whereNot('status', SprintStatus::Closed)
                ->get()
                ->map(fn(Sprint $sprint): array => [
                    'id' => $sprint->id,
                    'name' => $sprint->name,
                    'starts_on' => $sprint->starts_on->toDateString(),
                    'ends_on' => $sprint->ends_on->toDateString(),
                    'goal' => $sprint->goal,
                    'status' => $sprint->status,
                ]),
            'issues' => IssueResource::collection($project->issues()->orderBy('rank')->orderBy('id')->get())->resolve(),
            'columns' => $project->columns()->get()->map(fn(Column $column): array => [
                'id' => $column->id,
                'name' => $column->name,
                'category' => $column->category,
            ]),
            'people' => User::query()->orderBy('name')->get(['id', 'name']),
            'issue' => function () use ($request, $project, $findIssue): ?array {
                $issue = $request->filled('issue') ? $findIssue->handle($project, $request->string('issue')->toString()) : null;

                return $issue instanceof Issue ? IssueDetailResource::make($issue)->resolve($request) : null;
            },
        ]);
    }
}
