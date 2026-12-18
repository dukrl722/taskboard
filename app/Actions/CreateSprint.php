<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Enums\SprintStatus;
use App\Models\Project;
use App\Models\Sprint;
use Carbon\CarbonImmutable;

class CreateSprint
{
    public function handle(Project $project): Sprint
    {
        $sprints = $project->sprints()->get();
        $number = $sprints
            ->map(fn(Sprint $sprint): int => preg_match('/\d+/', $sprint->name, $match) === 1 ? (int) $match[0] : 0)
            ->push(0)
            ->max() + 1;
        $last = $sprints->last();
        $start = $last instanceof Sprint ? $last->ends_on->addDays(3) : CarbonImmutable::today();

        return $project->sprints()->create([
            'name' => "Sprint {$number}",
            'starts_on' => $start,
            'ends_on' => $start->addDays(11),
            'status' => SprintStatus::Future,
        ]);
    }
}
