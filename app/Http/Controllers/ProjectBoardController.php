<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Enums\ColumnCategory;
use App\Enums\ProjectTemplate;
use App\Enums\SprintStatus;
use App\Http\Resources\IssueResource;
use App\Models\Column;
use App\Models\Project;
use App\Models\Sprint;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Inertia\Inertia;
use Inertia\Response;

class ProjectBoardController extends Controller
{
    public function show(Project $project): Response
    {
        $sprint = $project->sprints()->where('status', SprintStatus::Active)->first();

        return Inertia::render('projects/board', [
            'project' => $project->only('id', 'name', 'key', 'template'),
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
                    ->orderBy('position')
                    ->get(),
            )->resolve(),
            'sprint' => $sprint instanceof Sprint ? [
                'id' => $sprint->id,
                'name' => $sprint->name,
                'starts_on' => $sprint->starts_on->toDateString(),
                'ends_on' => $sprint->ends_on->toDateString(),
                'goal' => $sprint->goal,
            ] : null,
            'people' => User::query()->orderBy('name')->get(['id', 'name']),
            'categories' => array_map(fn(ColumnCategory $category): array => [
                'value' => $category->value,
                'label' => $category->label(),
            ], ColumnCategory::cases()),
        ]);
    }
}
