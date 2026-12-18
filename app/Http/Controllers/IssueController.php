<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\CreateIssue;
use App\Actions\UpdateIssue;
use App\Http\Requests\IssueSelectionRequest;
use App\Http\Requests\StoreIssueRequest;
use App\Http\Requests\UpdateIssueRequest;
use App\Models\Issue;
use App\Models\Project;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class IssueController extends Controller
{
    public function store(StoreIssueRequest $request, Project $project, CreateIssue $createIssue): RedirectResponse
    {
        $column = $project->columns()->findOrFail($request->integer('column_id'));
        $user = $request->user();

        abort_if($user === null, Response::HTTP_UNAUTHORIZED);

        $createIssue->handle($column, $user, $request->toData());

        return back();
    }

    public function update(UpdateIssueRequest $request, Project $project, Issue $issue, UpdateIssue $updateIssue): RedirectResponse
    {
        $user = $request->user();

        abort_if($user === null, Response::HTTP_UNAUTHORIZED);

        $updateIssue->handle($issue, $user, $request->toData());

        return back();
    }

    public function destroy(IssueSelectionRequest $request, Project $project): RedirectResponse
    {
        $count = $project->issues()->whereKey($request->issueIds())->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => $count.' '.Str::plural('item', $count).' deleted']);

        return back();
    }
}
