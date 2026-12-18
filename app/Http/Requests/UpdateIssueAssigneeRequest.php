<?php

declare(strict_types = 1);

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Validation\Rule;

class UpdateIssueAssigneeRequest extends IssueSelectionRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'assignee_id' => ['present', 'nullable', 'integer', Rule::exists('users', 'id')],
        ];
    }
}
