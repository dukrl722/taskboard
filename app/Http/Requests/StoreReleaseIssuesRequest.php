<?php

declare(strict_types = 1);

namespace App\Http\Requests;

use App\Models\Project;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreReleaseIssuesRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        /** @var Project $project */
        $project = $this->route('project');

        return [
            'issues' => ['required', 'array', 'max:50'],
            'issues.*' => ['integer', 'distinct', Rule::exists('issues', 'id')->where('project_id', $project->id)],
        ];
    }

    /**
     * @return list<int>
     */
    public function issueIds(): array
    {
        return array_values(array_map(intval(...), (array) $this->input('issues', [])));
    }
}
