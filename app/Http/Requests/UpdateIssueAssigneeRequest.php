<?php

declare(strict_types = 1);

namespace App\Http\Requests;

use App\Models\Project;
use App\Rules\AssignableToProject;
use Illuminate\Contracts\Validation\ValidationRule;

class UpdateIssueAssigneeRequest extends IssueSelectionRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        /** @var Project $project */
        $project = $this->route('project');

        return [
            ...parent::rules(),
            'assignee_id' => ['present', 'nullable', 'integer', new AssignableToProject($project)],
        ];
    }
}
