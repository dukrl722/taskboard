<?php

declare(strict_types = 1);

namespace App\Http\Requests;

use App\Enums\IssueType;
use App\Enums\SprintStatus;
use App\Models\Project;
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
            'assignee_id' => ['nullable', 'integer', Rule::exists('users', 'id')],
            'sprint_id' => [
                'nullable',
                'integer',
                Rule::exists('sprints', 'id')
                    ->where('project_id', $project->id)
                    ->whereNot('status', SprintStatus::Closed->value),
            ],
        ];
    }

    /**
     * @return array{title: string, type: IssueType, assignee_id: int|null, sprint_id: int|null}
     */
    public function toData(): array
    {
        return [
            'title' => $this->string('title')->trim()->toString(),
            'type' => $this->enum('type', IssueType::class) ?? IssueType::Task,
            'assignee_id' => $this->filled('assignee_id') ? $this->integer('assignee_id') : null,
            'sprint_id' => $this->filled('sprint_id') ? $this->integer('sprint_id') : null,
        ];
    }
}
