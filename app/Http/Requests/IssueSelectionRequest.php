<?php

declare(strict_types = 1);

namespace App\Http\Requests;

use App\Models\Project;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IssueSelectionRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'issues' => ['required', 'array', 'min:1'],
            'issues.*' => ['integer', 'distinct', Rule::exists('issues', 'id')->where('project_id', $this->project()->id)],
        ];
    }

    /**
     * @return list<int>
     */
    public function issueIds(): array
    {
        return array_values(array_map(intval(...), (array) $this->input('issues')));
    }

    protected function project(): Project
    {
        /** @var Project */
        return $this->route('project');
    }
}
