<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\NotifyIssueActivity;
use App\Enums\IssueActivityType;
use App\Http\Requests\UpdateIssueAssigneeRequest;
use App\Models\Issue;
use App\Models\Project;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class IssueAssigneeController extends Controller
{
    public function update(UpdateIssueAssigneeRequest $request, Project $project, NotifyIssueActivity $notify): RedirectResponse
    {
        $user = $request->user();

        abort_if($user === null, Response::HTTP_UNAUTHORIZED);

        $issues = $request->issueIds();
        $assignee = $request->filled('assignee_id') ? User::query()->find($request->integer('assignee_id')) : null;
        $reassigned = $project->issues()->whereKey($issues)->get()->filter(fn(Issue $issue): bool => $issue->assignee_id !== $assignee?->id);

        $project->issues()->whereKey($issues)->update(['assignee_id' => $assignee?->id]);

        $reassigned->each(fn(Issue $issue) => $notify->handle($issue, $user, IssueActivityType::Assigned, [$assignee]));

        if (count($issues) > 1) {
            Inertia::flash('toast', [
                'type' => 'success',
                'message' => trans_choice('Assignee changed on :count item|Assignee changed on :count items', count($issues)),
            ]);
        }

        return back();
    }
}
