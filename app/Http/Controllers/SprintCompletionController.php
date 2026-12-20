<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\CompleteSprint;
use App\Models\Project;
use App\Models\Sprint;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;

class SprintCompletionController extends Controller
{
    public function store(Project $project, Sprint $sprint, CompleteSprint $completeSprint): RedirectResponse
    {
        ['moved' => $moved, 'to' => $to] = $completeSprint->handle($sprint);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $to instanceof Sprint
                ? trans_choice(':name completed · :count open item moved to :sprint|:name completed · :count open items moved to :sprint', $moved, ['name' => $sprint->name, 'sprint' => $to->name])
                : trans_choice(':name completed · :count open item moved to the backlog|:name completed · :count open items moved to the backlog', $moved, ['name' => $sprint->name]),
        ]);

        return back();
    }
}
