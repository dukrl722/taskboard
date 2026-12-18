<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Enums\ColumnCategory;
use App\Models\Column;
use App\Models\Issue;
use App\Models\Project;
use App\Models\User;
use Inertia\Inertia;
use Inertia\Response;

class ProjectBoardController extends Controller
{
    public function show(Project $project): Response
    {
        return Inertia::render('projects/board', [
            'project' => $project->only('id', 'name', 'key', 'template'),
            'columns' => $project->columns()->get()->map(fn(Column $column): array => [
                'id' => $column->id,
                'name' => $column->name,
                'wip_limit' => $column->wip_limit,
                'category' => $column->category,
            ]),
            'issues' => $project->issues()->orderBy('position')->get()->map(fn(Issue $issue): array => [
                'id' => $issue->id,
                'key' => "{$project->key}-{$issue->number}",
                'title' => $issue->title,
                'type' => $issue->type,
                'priority' => $issue->priority,
                'points' => $issue->points,
                'labels' => $issue->labels,
                'assignee_id' => $issue->assignee_id,
                'column_id' => $issue->column_id,
            ]),
            'people' => User::query()->orderBy('name')->get(['id', 'name']),
            'categories' => array_map(fn(ColumnCategory $category): array => [
                'value' => $category->value,
                'label' => $category->label(),
            ], ColumnCategory::cases()),
        ]);
    }
}
