<?php

declare(strict_types = 1);

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Validation\Rule;

class UpdateIssueStatusRequest extends IssueSelectionRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'column_id' => ['required', 'integer', Rule::exists('columns', 'id')->where('project_id', $this->project()->id)],
        ];
    }
}
