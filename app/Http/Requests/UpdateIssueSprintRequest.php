<?php

declare(strict_types = 1);

namespace App\Http\Requests;

use App\Enums\SprintStatus;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Validation\Rule;

class UpdateIssueSprintRequest extends IssueSelectionRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'sprint_id' => [
                'nullable',
                'integer',
                Rule::exists('sprints', 'id')
                    ->where('project_id', $this->project()->id)
                    ->whereNot('status', SprintStatus::Closed->value),
            ],
            'before_id' => ['nullable', 'integer', Rule::exists('issues', 'id')->where('project_id', $this->project()->id)],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'sprint_id.exists' => __('Choose a sprint that is still open.'),
        ];
    }
}
