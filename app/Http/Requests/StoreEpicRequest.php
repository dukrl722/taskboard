<?php

declare(strict_types = 1);

namespace App\Http\Requests;

use App\Enums\EpicColor;
use App\Models\Project;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreEpicRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        /** @var Project $project */
        $project = $this->route('project');

        return [
            'name' => ['required', 'string', 'max:60', Rule::unique('epics')->where('project_id', $project->id)],
            'color' => ['required', Rule::enum(EpicColor::class)],
            'description' => ['nullable', 'string', 'max:2000'],
            'due_on' => ['nullable', 'date'],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function messages(): array
    {
        return [
            'name.required' => __('Enter a name for the epic.'),
            'name.unique' => __('Another epic already uses this name.'),
        ];
    }

    /**
     * @return array{name: string, color: EpicColor, description: string|null, due_on: string|null}
     */
    public function toData(): array
    {
        return [
            'name' => $this->string('name')->toString(),
            'color' => $this->enum('color', EpicColor::class) ?? EpicColor::Purple,
            'description' => $this->filled('description') ? $this->string('description')->trim()->toString() : null,
            'due_on' => $this->filled('due_on') ? $this->string('due_on')->toString() : null,
        ];
    }

    protected function prepareForValidation(): void
    {
        $this->merge(['name' => trim((string) $this->input('name'))]);
    }
}
