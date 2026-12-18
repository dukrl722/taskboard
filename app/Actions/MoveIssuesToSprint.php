<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Models\Issue;
use App\Models\Project;
use App\Models\Sprint;
use Illuminate\Support\Facades\DB;

class MoveIssuesToSprint
{
    /**
     * @param  list<int>  $issueIds
     */
    public function handle(Project $project, array $issueIds, ?Sprint $sprint, ?Issue $before): void
    {
        DB::transaction(function () use ($project, $issueIds, $sprint, $before): void {
            $moving = $project->issues()
                ->whereKey($issueIds)
                ->orderBy('rank')
                ->orderBy('id')
                ->pluck('id')
                ->map(intval(...))
                ->values()
                ->all();

            $order = $project->issues()
                ->where('sprint_id', $sprint?->id)
                ->whereKeyNot($moving)
                ->orderBy('rank')
                ->orderBy('id')
                ->pluck('id')
                ->map(intval(...))
                ->values()
                ->all();

            $index = $before instanceof Issue ? array_search($before->id, $order, true) : false;
            array_splice($order, $index === false ? count($order) : $index, 0, $moving);

            $project->issues()->whereKey($moving)->update(['sprint_id' => $sprint?->id]);

            foreach ($order as $rank => $id) {
                Issue::query()->whereKey($id)->update(['rank' => $rank + 1]);
            }
        });
    }
}
