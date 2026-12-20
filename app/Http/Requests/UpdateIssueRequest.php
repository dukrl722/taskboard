<?php

declare(strict_types = 1);

namespace App\Http\Requests;

use App\Enums\IssuePriority;
use App\Enums\IssueType;
use App\Enums\SprintStatus;
use App\Models\Issue;
use App\Models\Project;
use App\Rules\AssignableToProject;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateIssueRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        /** @var Project $project */
        $project = $this->route('project');
        /** @var Issue $issue */
        $issue = $this->route('issue');

        return [
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['sometimes', 'nullable', 'string', 'max:20000'],
            'type' => ['sometimes', Rule::enum(IssueType::class)],
            'priority' => ['sometimes', Rule::enum(IssuePriority::class)],
            'points' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:99'],
            'labels' => ['sometimes', 'array', 'max:10'],
            'labels.*' => ['string', 'max:30', 'distinct'],
            'due_on' => ['sometimes', 'nullable', 'date'],
            'assignee_id' => ['sometimes', 'nullable', 'integer', new AssignableToProject($project)],
            'reporter_id' => ['sometimes', 'nullable', 'integer', new AssignableToProject($project)],
            'epic_id' => ['sometimes', 'nullable', 'integer', Rule::exists('epics', 'id')->where('project_id', $project->id)],
            'column_id' => ['sometimes', 'integer', Rule::exists('columns', 'id')->where('project_id', $project->id)],
            'sprint_id' => [
                'sometimes',
                'nullable',
                'integer',
                Rule::when($this->integer('sprint_id') !== $issue->sprint_id, [
                    Rule::exists('sprints', 'id')
                        ->where('project_id', $project->id)
                        ->whereNot('status', SprintStatus::Closed->value),
                ]),
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function messages(): array
    {
        return [
            'sprint_id.exists' => __('Choose a sprint that is still open.'),
        ];
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('labels')) {
            $this->merge([
                'labels' => collect((array) $this->input('labels'))
                    ->map(fn(mixed $label): string => mb_strtolower(trim((string) $label)))
                    ->filter()
                    ->values()
                    ->all(),
            ]);
        }

        if ($this->has('title')) {
            $this->merge(['title' => trim((string) $this->input('title'))]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function toData(): array
    {
        $data = $this->validated();

        foreach (['description', 'due_on'] as $field) {
            if (array_key_exists($field, $data) && $data[$field] === '') {
                $data[$field] = null;
            }
        }

        if (array_key_exists('type', $data)) {
            $data['type'] = IssueType::from($data['type']);
        }

        if (array_key_exists('priority', $data)) {
            $data['priority'] = IssuePriority::from((int) $data['priority']);
        }

        return $data;
    }
}
