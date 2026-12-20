<?php

declare(strict_types = 1);

namespace App\Http\Requests;

use App\Models\Project;
use App\Rules\AssignableToProject;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateIssuePlacementRequest extends FormRequest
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
            'before_id' => ['nullable', 'integer', Rule::exists('issues', 'id')->where('project_id', $project->id)],
            'assignee_id' => ['sometimes', 'nullable', 'integer', new AssignableToProject($project)],
            'epic_id' => ['sometimes', 'nullable', 'integer', Rule::exists('epics', 'id')->where('project_id', $project->id)],
        ];
    }
}
