<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Enums\SprintStatus;
use App\Models\Sprint;
use Illuminate\Validation\ValidationException;

class StartSprint
{
    public function handle(Sprint $sprint): void
    {
        $active = Sprint::query()
            ->where('project_id', $sprint->project_id)
            ->where('status', SprintStatus::Active)
            ->first();

        if ($active instanceof Sprint) {
            throw ValidationException::withMessages([
                'sprint' => __('Complete :name before starting another sprint', ['name' => $active->name]),
            ]);
        }

        $sprint->update(['status' => SprintStatus::Active]);
    }
}
