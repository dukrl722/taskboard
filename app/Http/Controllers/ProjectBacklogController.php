<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Enums\SprintStatus;
use App\Http\Resources\IssueResource;
use App\Models\Column;
use App\Models\Project;
use App\Models\Sprint;
use App\Models\User;
use Inertia\Inertia;
use Inertia\Response;

class ProjectBacklogController extends Controller
{
    public function show(Project $project): Response
    {
        return Inertia::render('projects/backlog', [
            'project' => $project->only('id', 'name', 'key', 'template'),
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
        ]);
    }
}
