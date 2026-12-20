<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\CreateSprint;
use App\Models\Project;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;

class SprintController extends Controller
{
    public function store(Project $project, CreateSprint $createSprint): RedirectResponse
    {
        $sprint = $createSprint->handle($project);

        Inertia::flash('toast', ['type' => 'success', 'message' => __(':name created', ['name' => $sprint->name])]);

        return back();
    }
}
