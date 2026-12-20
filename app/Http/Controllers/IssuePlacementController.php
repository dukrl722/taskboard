<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\MoveIssue;
use App\Actions\NotifyIssueActivity;
use App\Actions\UpdateIssue;
use App\Enums\IssueActivityType;
use App\Http\Requests\UpdateIssuePlacementRequest;
use App\Models\Issue;
use App\Models\Project;
use Illuminate\Http\RedirectResponse;
use Symfony\Component\HttpFoundation\Response;

class IssuePlacementController extends Controller
{
    public function update(UpdateIssuePlacementRequest $request, Project $project, Issue $issue, MoveIssue $moveIssue, UpdateIssue $updateIssue, NotifyIssueActivity $notify): RedirectResponse
    {
        $user = $request->user();

        abort_if($user === null, Response::HTTP_UNAUTHORIZED);

        $column = $project->columns()->findOrFail($request->integer('column_id'));
        $before = $request->filled('before_id') ? $project->issues()->find($request->integer('before_id')) : null;
        $moved = $issue->column_id !== $column->id;
        $assigneeBefore = $issue->assignee_id;

        $moveIssue->handle($issue, $column, $before instanceof Issue ? $before : null);

        if ($request->has('assignee_id')) {
            $issue->update(['assignee_id' => $request->filled('assignee_id') ? $request->integer('assignee_id') : null]);
        }

        if ($request->has('epic_id')) {
            $updateIssue->handle($issue, $user, ['epic_id' => $request->filled('epic_id') ? $request->integer('epic_id') : null]);
        }

        $issue->load(['assignee', 'reporter']);

        if ($issue->assignee_id !== $assigneeBefore) {
            $notify->handle($issue, $user, IssueActivityType::Assigned, [$issue->assignee]);
        }

        if ($moved) {
            $notify->handle($issue, $user, IssueActivityType::StatusChanged, [$issue->assignee, $issue->reporter], $column->name);
        }

        return back();
    }
}
