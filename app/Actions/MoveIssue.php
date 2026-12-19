<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Models\Column;
use App\Models\Issue;
use Illuminate\Support\Facades\DB;

class MoveIssue
{
    public function handle(Issue $issue, Column $column, ?Issue $before): void
    {
        DB::transaction(function () use ($issue, $column, $before): void {
            $order = $column->issues()
                ->whereKeyNot($issue->id)
                ->orderBy('position')
                ->pluck('id')
                ->map(intval(...))
                ->values()
                ->all();

            $index = $before instanceof Issue ? array_search($before->id, $order, true) : false;
            array_splice($order, $index === false ? count($order) : $index, 0, [$issue->id]);

            if ($issue->column_id !== $column->id) {
                $issue->transitions()->create(['from_column_id' => $issue->column_id, 'column_id' => $column->id]);
            }

            $issue->update(['column_id' => $column->id]);

            foreach ($order as $position => $id) {
                Issue::query()->whereKey($id)->update(['position' => $position + 1]);
            }
        });
    }
}
