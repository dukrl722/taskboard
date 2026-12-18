<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Models\Project;
use Illuminate\Support\Facades\DB;

class ReorderColumns
{
    /**
     * @param  list<int>  $columnIds
     */
    public function handle(Project $project, array $columnIds): void
    {
        DB::transaction(function () use ($project, $columnIds): void {
            foreach ($columnIds as $index => $id) {
                $project->columns()->whereKey($id)->update(['position' => $index + 1]);
            }
        });
    }
}
