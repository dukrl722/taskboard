<?php

declare(strict_types = 1);

namespace App\Http\Requests;

use App\Enums\ColumnCategory;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateColumnRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:60'],
            'wip_limit' => ['nullable', 'integer', 'min:0', 'max:999'],
            'category' => ['required', Rule::enum(ColumnCategory::class)],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => __('Enter a name for the column.'),
        ];
    }

    /**
     * @return array{name: string, wip_limit: int, category: ColumnCategory}
     */
    public function toData(): array
    {
        return [
            'name' => $this->string('name')->trim()->toString(),
            'wip_limit' => $this->integer('wip_limit'),
            'category' => $this->enum('category', ColumnCategory::class) ?? ColumnCategory::InProgress,
        ];
    }
}
