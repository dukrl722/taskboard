<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\UpdateIssue;
use App\Http\Requests\UpdateIssueEpicRequest;
use App\Models\Epic;
use App\Models\Issue;
use App\Models\Project;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class IssueEpicController extends Controller
{
    public function update(UpdateIssueEpicRequest $request, Project $project, UpdateIssue $updateIssue): RedirectResponse
    {
        $user = $request->user();

        abort_if($user === null, Response::HTTP_UNAUTHORIZED);

        $epic = $request->filled('epic_id') ? $project->epics()->find($request->integer('epic_id')) : null;
        $issues = $project->issues()->whereKey($request->issueIds())->get();

        $issues->each(fn(Issue $issue) => $updateIssue->handle($issue, $user, ['epic_id' => $epic?->id]));

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $epic instanceof Epic
                ? trans_choice(':count item added to :epic|:count items added to :epic', $issues->count(), ['epic' => $epic->name])
                : trans_choice('Epic removed from :count item|Epic removed from :count items', $issues->count()),
        ]);

        return back();
    }
}
