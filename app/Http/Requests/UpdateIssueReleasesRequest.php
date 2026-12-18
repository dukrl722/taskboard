<?php

declare(strict_types = 1);

namespace App\Http\Requests;

use App\Models\Project;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateIssueReleasesRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        /** @var Project $project */
        $project = $this->route('project');

        return [
            'releases' => ['present', 'array', 'max:10'],
            'releases.*' => ['integer', 'distinct', Rule::exists('releases', 'id')->where('project_id', $project->id)],
        ];
    }

    /**
     * @return list<int>
     */
    public function releaseIds(): array
    {
        return array_values(array_map(intval(...), (array) $this->input('releases', [])));
    }
}
