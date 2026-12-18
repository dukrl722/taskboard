<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\CreateSubtask;
use App\Http\Requests\StoreSubtaskRequest;
use App\Http\Requests\UpdateSubtaskRequest;
use App\Models\Issue;
use App\Models\Project;
use App\Models\Subtask;
use Illuminate\Http\RedirectResponse;

class SubtaskController extends Controller
{
    public function store(StoreSubtaskRequest $request, Project $project, Issue $issue, CreateSubtask $createSubtask): RedirectResponse
    {
        $createSubtask->handle($issue, $request->string('title')->trim()->toString());

        return back();
    }

    public function update(UpdateSubtaskRequest $request, Project $project, Issue $issue, Subtask $subtask): RedirectResponse
    {
        $subtask->update(['done' => $request->boolean('done')]);

        return back();
    }

    public function destroy(Project $project, Issue $issue, Subtask $subtask): RedirectResponse
    {
        $subtask->delete();

        return back();
    }
}
