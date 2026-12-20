<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\MoveIssue;
use App\Actions\NotifyIssueActivity;
use App\Enums\IssueActivityType;
use App\Http\Requests\UpdateIssueStatusRequest;
use App\Models\Issue;
use App\Models\Project;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class IssueStatusController extends Controller
{
    public function update(UpdateIssueStatusRequest $request, Project $project, MoveIssue $moveIssue, NotifyIssueActivity $notify): RedirectResponse
    {
        $user = $request->user();

        abort_if($user === null, Response::HTTP_UNAUTHORIZED);

        $column = $project->columns()->findOrFail($request->integer('column_id'));
        $issues = $project->issues()->with(['assignee', 'reporter'])->whereKey($request->issueIds())->get();

        $issues->each(function (Issue $issue) use ($column, $moveIssue, $notify, $user): void {
            $moved = $issue->column_id !== $column->id;

            $moveIssue->handle($issue, $column, null);

            if ($moved) {
                $notify->handle($issue, $user, IssueActivityType::StatusChanged, [$issue->assignee, $issue->reporter], $column->name);
            }
        });

        if ($issues->count() > 1) {
            Inertia::flash('toast', [
                'type' => 'success',
                'message' => trans_choice('Status changed on :count item|Status changed on :count items', $issues->count()),
            ]);
        }

        return back();
    }
}
