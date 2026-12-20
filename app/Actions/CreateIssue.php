<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Enums\IssueActivityType;
use App\Enums\IssuePriority;
use App\Enums\IssueType;
use App\Models\Column;
use App\Models\Issue;
use App\Models\Project;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class CreateIssue
{
    public function __construct(
        private readonly CreateSubtask $createSubtask,
        private readonly NotifyIssueActivity $notify,
    ) {}

    /**
     * @param  array{title: string, type: IssueType, assignee_id: int|null, sprint_id: int|null, priority?: IssuePriority, description?: string|null, points?: int|null, labels?: list<string>, due_on?: string|null, reporter_id?: int|null, epic_id?: int|null, subtasks?: list<string>}  $attributes
     */
    public function handle(Column $column, User $reporter, array $attributes): Issue
    {
        $issue = DB::transaction(function () use ($column, $reporter, $attributes): Issue {
            $project = Project::query()->lockForUpdate()->findOrFail($column->project_id);
            $project->increment('last_issue_number');

            $subtasks = $attributes['subtasks'] ?? [];
            unset($attributes['subtasks']);

            $issue = Issue::query()->create([
                'priority' => IssuePriority::Medium,
                'labels' => [],
                ...array_filter($attributes, fn(mixed $value): bool => $value !== null),
                'reporter_id' => $attributes['reporter_id'] ?? $reporter->id,
                'project_id' => $project->id,
                'column_id' => $column->id,
                'number' => $project->last_issue_number,
                'position' => (int) $column->issues()->max('position') + 1,
                'rank' => (int) $project->issues()->max('rank') + 1,
            ]);

            $issue->transitions()->create(['column_id' => $column->id]);

            foreach ($subtasks as $title) {
                $this->createSubtask->handle($issue, $title);
            }

            return $issue;
        });

        $this->notify->handle($issue, $reporter, IssueActivityType::Assigned, [$issue->assignee]);

        return $issue;
    }
}
