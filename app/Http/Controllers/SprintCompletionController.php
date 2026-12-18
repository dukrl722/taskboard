<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\CompleteSprint;
use App\Models\Project;
use App\Models\Sprint;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Str;
use Inertia\Inertia;

class SprintCompletionController extends Controller
{
    public function store(Project $project, Sprint $sprint, CompleteSprint $completeSprint): RedirectResponse
    {
        ['moved' => $moved, 'to' => $to] = $completeSprint->handle($sprint);
        $items = $moved.' open '.Str::plural('item', $moved);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "{$sprint->name} completed · {$items} moved to ".($to->name ?? 'the backlog'),
        ]);

        return back();
    }
}
