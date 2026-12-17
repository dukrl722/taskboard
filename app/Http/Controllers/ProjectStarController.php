<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Models\Project;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ProjectStarController extends Controller
{
    public function store(Request $request, Project $project): RedirectResponse
    {
        $project->starredBy()->syncWithoutDetaching([$request->user()?->id]);

        return back();
    }

    public function destroy(Request $request, Project $project): RedirectResponse
    {
        $project->starredBy()->detach($request->user()?->id);

        return back();
    }
}
