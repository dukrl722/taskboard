<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Enums\ColumnCategory;
use App\Enums\SprintStatus;
use App\Models\Sprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CompleteSprint
{
    /**
     * @return array{moved: int, to: Sprint|null}
     */
    public function handle(Sprint $sprint): array
    {
        if ($sprint->status !== SprintStatus::Active) {
            throw ValidationException::withMessages(['sprint' => __('Only an active sprint can be completed.')]);
        }

        return DB::transaction(function () use ($sprint): array {
            $next = Sprint::query()
                ->where('project_id', $sprint->project_id)
                ->where('status', SprintStatus::Future)
                ->whereKeyNot($sprint->id)
                ->oldest('starts_on')
                ->orderBy('id')
                ->first();

            $moved = $sprint->issues()
                ->whereRelation('column', 'category', '!=', ColumnCategory::Done)
                ->update(['sprint_id' => $next?->id]);

            $sprint->update(['status' => SprintStatus::Closed]);

            return ['moved' => $moved, 'to' => $next];
        });
    }
}
