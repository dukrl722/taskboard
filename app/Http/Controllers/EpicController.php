<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Http\Requests\StoreEpicRequest;
use App\Http\Requests\UpdateEpicRequest;
use App\Models\Epic;
use App\Models\Project;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;

class EpicController extends Controller
{
    public function store(StoreEpicRequest $request, Project $project): RedirectResponse
    {
        $epic = $project->epics()->create($request->toData());

        Inertia::flash('toast', ['type' => 'success', 'message' => __(':name created', ['name' => $epic->name])]);

        return back();
    }

    public function update(UpdateEpicRequest $request, Project $project, Epic $epic): RedirectResponse
    {
        $epic->update($request->toData());

        return back();
    }

    public function destroy(Project $project, Epic $epic): RedirectResponse
    {
        $epic->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __(':name deleted', ['name' => $epic->name])]);

        return back();
    }
}
