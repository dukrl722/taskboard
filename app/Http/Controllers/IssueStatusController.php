<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\MoveIssue;
use App\Http\Requests\UpdateIssueStatusRequest;
use App\Models\Issue;
use App\Models\Project;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;

class IssueStatusController extends Controller
{
    public function update(UpdateIssueStatusRequest $request, Project $project, MoveIssue $moveIssue): RedirectResponse
    {
        $column = $project->columns()->findOrFail($request->integer('column_id'));
        $issues = $project->issues()->whereKey($request->issueIds())->get();

        $issues->each(fn(Issue $issue) => $moveIssue->handle($issue, $column, null));

        if ($issues->count() > 1) {
            Inertia::flash('toast', [
                'type' => 'success',
                'message' => trans_choice('Status changed on :count item|Status changed on :count items', $issues->count()),
            ]);
        }

        return back();
    }
}
