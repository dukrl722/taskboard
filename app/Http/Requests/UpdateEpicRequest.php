<?php

declare(strict_types = 1);

namespace App\Http\Requests;

use App\Enums\EpicColor;
use App\Models\Epic;
use App\Models\Project;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateEpicRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        /** @var Project $project */
        $project = $this->route('project');
        /** @var Epic $epic */
        $epic = $this->route('epic');

        return [
            'name' => ['sometimes', 'required', 'string', 'max:60', Rule::unique('epics')->where('project_id', $project->id)->ignore($epic)],
            'color' => ['sometimes', Rule::enum(EpicColor::class)],
            'description' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'due_on' => ['sometimes', 'nullable', 'date'],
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
     * @return array<string, mixed>
     */
    public function toData(): array
    {
        $data = $this->validated();

        foreach (['description', 'due_on'] as $field) {
            if (array_key_exists($field, $data) && $data[$field] === '') {
                $data[$field] = null;
            }
        }

        return $data;
    }

    protected function prepareForValidation(): void
    {
        foreach (['name', 'description'] as $field) {
            if ($this->has($field) && is_string($this->input($field))) {
                $this->merge([$field => trim($this->string($field)->toString())]);
            }
        }
    }
}
