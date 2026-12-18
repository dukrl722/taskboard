<?php

declare(strict_types = 1);

namespace App\Http\Requests;

use App\Models\Project;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateCodeHostConnectionRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        /** @var Project $project */
        $project = $this->route('project');

        return [
            'opened_column_id' => ['present', 'nullable', 'integer', Rule::exists('columns', 'id')->where('project_id', $project->id)],
            'merged_column_id' => ['present', 'nullable', 'integer', Rule::exists('columns', 'id')->where('project_id', $project->id)],
        ];
    }

    /**
     * @return array{opened_column_id: int|null, merged_column_id: int|null}
     */
    public function toData(): array
    {
        return [
            'opened_column_id' => $this->filled('opened_column_id') ? $this->integer('opened_column_id') : null,
            'merged_column_id' => $this->filled('merged_column_id') ? $this->integer('merged_column_id') : null,
        ];
    }
}
