<?php

declare(strict_types = 1);

namespace App\Http\Requests;

use App\Models\Project;
use App\Rules\ListsEveryProjectColumn;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class UpdateColumnOrderRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        /** @var Project $project */
        $project = $this->route('project');

        return [
            'columns' => ['required', 'array', new ListsEveryProjectColumn($project)],
            'columns.*' => ['integer', 'distinct'],
        ];
    }

    /**
     * @return list<int>
     */
    public function columnIds(): array
    {
        return array_values(array_map(intval(...), (array) $this->input('columns')));
    }
}
