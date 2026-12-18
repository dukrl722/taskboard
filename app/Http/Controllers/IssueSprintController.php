<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\MoveIssuesToSprint;
use App\Http\Requests\UpdateIssueSprintRequest;
use App\Models\Issue;
use App\Models\Project;
use App\Models\Sprint;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Str;
use Inertia\Inertia;

class IssueSprintController extends Controller
{
    public function update(UpdateIssueSprintRequest $request, Project $project, MoveIssuesToSprint $moveIssuesToSprint): RedirectResponse
    {
        $issues = $request->issueIds();
        $sprint = $request->filled('sprint_id') ? $project->sprints()->find($request->integer('sprint_id')) : null;
        $before = $request->filled('before_id') ? $project->issues()->find($request->integer('before_id')) : null;
        $sprint = $sprint instanceof Sprint ? $sprint : null;

        $moveIssuesToSprint->handle($project, $issues, $sprint, $before instanceof Issue ? $before : null);

        if (count($issues) > 1) {
            Inertia::flash('toast', [
                'type' => 'success',
                'message' => count($issues).' '.Str::plural('item', count($issues)).' moved to '.($sprint->name ?? 'the backlog'),
            ]);
        }

        return back();
    }
}
