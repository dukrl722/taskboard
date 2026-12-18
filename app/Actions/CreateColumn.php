<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Enums\ColumnCategory;
use App\Models\Column;
use App\Models\Project;
use Illuminate\Support\Facades\DB;

class CreateColumn
{
    /**
     * @param  array{name: string, wip_limit: int, category: ColumnCategory}  $attributes
     */
    public function handle(Project $project, array $attributes): Column
    {
        return DB::transaction(function () use ($project, $attributes): Column {
            $firstDone = $project->columns()->where('category', ColumnCategory::Done)->first();
            $position = $firstDone instanceof Column ? $firstDone->position : (int) $project->columns()->max('position') + 1;

            $project->columns()->where('position', '>=', $position)->increment('position');

            return $project->columns()->create([...$attributes, 'position' => $position]);
        });
    }
}
