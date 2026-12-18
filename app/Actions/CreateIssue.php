<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Enums\IssuePriority;
use App\Enums\IssueType;
use App\Models\Column;
use App\Models\Issue;
use App\Models\Project;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class CreateIssue
{
    /**
     * @param  array{title: string, type: IssueType, assignee_id: int|null, sprint_id: int|null}  $attributes
     */
    public function handle(Column $column, User $reporter, array $attributes): Issue
    {
        return DB::transaction(function () use ($column, $reporter, $attributes): Issue {
            $project = Project::query()->lockForUpdate()->findOrFail($column->project_id);
            $project->increment('last_issue_number');

            return Issue::query()->create([
                ...$attributes,
                'project_id' => $project->id,
                'column_id' => $column->id,
                'number' => $project->last_issue_number,
                'priority' => IssuePriority::Medium,
                'labels' => [],
                'reporter_id' => $reporter->id,
                'position' => (int) $column->issues()->max('position') + 1,
                'rank' => (int) $project->issues()->max('rank') + 1,
            ]);
        });
    }
}
