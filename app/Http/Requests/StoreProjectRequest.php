<?php

declare(strict_types = 1);

namespace App\Http\Requests;

use App\Enums\CodeHost;
use App\Enums\ProjectAccess;
use App\Enums\ProjectManagement;
use App\Enums\ProjectTemplate;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreProjectRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'key' => ['required', 'string', 'regex:/^[A-Z][A-Z0-9]{1,5}$/', Rule::unique('projects', 'key')],
            'management' => ['required', Rule::enum(ProjectManagement::class)],
            'access' => ['required', Rule::enum(ProjectAccess::class)],
            'template' => ['required', Rule::enum(ProjectTemplate::class)],
            'lead_id' => ['nullable', 'integer', Rule::exists('users', 'id')],
            'code_host' => ['nullable', Rule::enum(CodeHost::class)->only(array_filter(CodeHost::cases(), fn(CodeHost $codeHost): bool => $codeHost->isConfigured()))],
            'repository' => ['nullable', 'required_with:code_host', 'string', 'max:255', 'regex:/^[\w.-]+(\/[\w.-]+)+$/'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => 'Enter a name for your project.',
            'key.required' => 'Enter a key for your project.',
            'key.regex' => 'Key must start with a letter and have 2 to 6 letters or numbers.',
            'key.unique' => 'Another project already uses the key :input.',
            'code_host.enum' => 'This code host isn’t set up on this server yet.',
            'repository.required_with' => 'Enter the repository to link.',
            'repository.regex' => 'Enter the repository as owner/name, or paste its URL.',
        ];
    }

    /**
     * @return array{name: string, key: string, management: ProjectManagement, access: ProjectAccess, template: ProjectTemplate, lead_id: int|null}
     */
    public function toData(): array
    {
        return [
            'name' => $this->string('name')->trim()->toString(),
            'key' => $this->string('key')->toString(),
            'management' => $this->enum('management', ProjectManagement::class) ?? ProjectManagement::Team,
            'access' => $this->enum('access', ProjectAccess::class) ?? ProjectAccess::Open,
            'template' => $this->enum('template', ProjectTemplate::class) ?? ProjectTemplate::Kanban,
            'lead_id' => $this->filled('lead_id') ? $this->integer('lead_id') : null,
        ];
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'key' => mb_strtoupper(trim((string) $this->input('key'))),
            'repository' => preg_replace(['#^https?://[^/]+/#', '#\.git$#', '#/+$#'], '', trim((string) $this->input('repository'))) ?: null,
        ]);
    }
}
