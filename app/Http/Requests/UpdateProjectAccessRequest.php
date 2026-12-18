<?php

declare(strict_types = 1);

namespace App\Http\Requests;

use App\Enums\ProjectAccess;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateProjectAccessRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'access' => ['required', Rule::enum(ProjectAccess::class)],
        ];
    }
}
