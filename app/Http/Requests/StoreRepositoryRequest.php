<?php

declare(strict_types = 1);

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StoreRepositoryRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'repository' => ['required', 'string', 'max:255', 'regex:/^[\w.-]+(\/[\w.-]+)+$/'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'repository.required' => __('Choose a repository.'),
            'repository.regex' => __('Enter the repository as owner/name, or paste its URL.'),
        ];
    }

    protected function prepareForValidation(): void
    {
        $path = preg_replace(['#^https?://[^/]+/#', '#\.git$#', '#/+$#'], '', trim((string) $this->input('repository')));

        $this->merge(['repository' => $path]);
    }
}
