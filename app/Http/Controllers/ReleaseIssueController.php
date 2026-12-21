<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\AddIssuesToRelease;
use App\Actions\RemoveIssueFromRelease;
use App\Http\Requests\StoreReleaseIssuesRequest;
use App\Models\Issue;
use App\Models\Project;
use App\Models\Release;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class ReleaseIssueController extends Controller
{
    public function store(StoreReleaseIssuesRequest $request, Project $project, Release $release, AddIssuesToRelease $addIssues): RedirectResponse
    {
        $user = $request->user();

        abort_if($user === null, Response::HTTP_UNAUTHORIZED);

        $added = $addIssues->handle($release, $user, $request->issueIds());

        Inertia::flash('toast', ['type' => 'success', 'message' => trans_choice(':count item added to :name|:count items added to :name', $added, ['name' => $release->name])]);

        return back();
    }

    public function destroy(Request $request, Project $project, Release $release, Issue $issue, RemoveIssueFromRelease $removeIssue): RedirectResponse
    {
        $user = $request->user();

        abort_if($user === null, Response::HTTP_UNAUTHORIZED);

        $removeIssue->handle($release, $user, $issue);

        return back();
    }
}
