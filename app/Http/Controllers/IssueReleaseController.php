<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\SyncIssueReleases;
use App\Http\Requests\UpdateIssueReleasesRequest;
use App\Models\Issue;
use App\Models\Project;
use Illuminate\Http\RedirectResponse;
use Symfony\Component\HttpFoundation\Response;

class IssueReleaseController extends Controller
{
    public function update(UpdateIssueReleasesRequest $request, Project $project, Issue $issue, SyncIssueReleases $syncIssueReleases): RedirectResponse
    {
        $user = $request->user();

        abort_if($user === null, Response::HTTP_UNAUTHORIZED);

        $syncIssueReleases->handle($issue, $user, $request->releaseIds());

        return back();
    }
}
