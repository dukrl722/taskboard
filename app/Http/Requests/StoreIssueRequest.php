<?php

declare(strict_types = 1);

namespace App\Http\Requests;

use App\Enums\IssuePriority;
use App\Enums\IssueType;
use App\Enums\SprintStatus;
use App\Models\Project;
use App\Rules\AssignableToProject;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreIssueRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        /** @var Project $project */
        $project = $this->route('project');

        return [
            'column_id' => ['required', 'integer', Rule::exists('columns', 'id')->where('project_id', $project->id)],
            'title' => ['required', 'string', 'max:255'],
            'type' => ['required', Rule::enum(IssueType::class)],
            'assignee_id' => ['nullable', 'integer', new AssignableToProject($project)],
            'reporter_id' => ['nullable', 'integer', new AssignableToProject($project)],
            'description' => ['nullable', 'string', 'max:20000'],
            'priority' => ['nullable', Rule::enum(IssuePriority::class)],
            'points' => ['nullable', 'integer', 'min:0', 'max:99'],
            'labels' => ['array', 'max:10'],
            'labels.*' => ['string', 'max:30', 'distinct'],
            'due_on' => ['nullable', 'date'],
            'epic_id' => ['nullable', 'integer', Rule::exists('epics', 'id')->where('project_id', $project->id)],
            'subtasks' => ['array', 'max:50'],
            'subtasks.*' => ['string', 'max:255'],
            'sprint_id' => [
                'nullable',
                'integer',
                Rule::exists('sprints', 'id')
                    ->where('project_id', $project->id)
                    ->whereNot('status', SprintStatus::Closed->value),
            ],
        ];
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'labels' => collect((array) $this->input('labels', []))
                ->map(fn(mixed $label): string => mb_strtolower(trim((string) $label)))
                ->filter()
                ->values()
                ->all(),
            'subtasks' => collect((array) $this->input('subtasks', []))
                ->map(fn(mixed $title): string => trim((string) $title))
                ->filter()
                ->values()
                ->all(),
        ]);
    }

    /**
     * @return array{title: string, type: IssueType, priority: IssuePriority, description: string|null, points: int|null, labels: list<string>, due_on: string|null, assignee_id: int|null, reporter_id: int|null, sprint_id: int|null, epic_id: int|null, subtasks: list<string>}
     */
    public function toData(): array
    {
        /** @var list<string> $labels */
        $labels = $this->input('labels');
        /** @var list<string> $subtasks */
        $subtasks = $this->input('subtasks');

        return [
            'title' => $this->string('title')->trim()->toString(),
            'type' => $this->enum('type', IssueType::class) ?? IssueType::Task,
            'priority' => $this->filled('priority') ? IssuePriority::from($this->integer('priority')) : IssuePriority::Medium,
            'description' => $this->filled('description') ? $this->string('description')->toString() : null,
            'points' => $this->filled('points') ? $this->integer('points') : null,
            'labels' => $labels,
            'due_on' => $this->filled('due_on') ? $this->string('due_on')->toString() : null,
            'assignee_id' => $this->filled('assignee_id') ? $this->integer('assignee_id') : null,
            'reporter_id' => $this->filled('reporter_id') ? $this->integer('reporter_id') : null,
            'sprint_id' => $this->filled('sprint_id') ? $this->integer('sprint_id') : null,
            'epic_id' => $this->filled('epic_id') ? $this->integer('epic_id') : null,
            'subtasks' => $subtasks,
        ];
    }
}
