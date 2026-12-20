<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\StartSprint;
use App\Models\Project;
use App\Models\Sprint;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;

class SprintActivationController extends Controller
{
    public function store(Project $project, Sprint $sprint, StartSprint $startSprint): RedirectResponse
    {
        $startSprint->handle($sprint);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Sprint started · see it on the Board tab')]);

        return back();
    }
}
