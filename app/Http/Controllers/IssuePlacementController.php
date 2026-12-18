<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\MoveIssue;
use App\Http\Requests\UpdateIssuePlacementRequest;
use App\Models\Issue;
use App\Models\Project;
use Illuminate\Http\RedirectResponse;

class IssuePlacementController extends Controller
{
    public function update(UpdateIssuePlacementRequest $request, Project $project, Issue $issue, MoveIssue $moveIssue): RedirectResponse
    {
        $column = $project->columns()->findOrFail($request->integer('column_id'));
        $before = $request->filled('before_id') ? $project->issues()->find($request->integer('before_id')) : null;

        $moveIssue->handle($issue, $column, $before instanceof Issue ? $before : null);

        if ($request->has('assignee_id')) {
            $issue->update(['assignee_id' => $request->filled('assignee_id') ? $request->integer('assignee_id') : null]);
        }

        return back();
    }
}
