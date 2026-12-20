<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Models\Column;
use Illuminate\Validation\ValidationException;

class DeleteColumn
{
    public function handle(Column $column): void
    {
        $issues = $column->issues()->count();

        if ($issues > 0) {
            throw ValidationException::withMessages([
                'column' => trans_choice('Move the :count item out before deleting this column|Move the :count items out before deleting this column', $issues),
            ]);
        }

        if (Column::query()->where('project_id', $column->project_id)->count() < 2) {
            throw ValidationException::withMessages(['column' => __('A board needs at least one column.')]);
        }

        $column->delete();
    }
}
