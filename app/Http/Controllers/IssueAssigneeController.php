<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Http\Requests\UpdateIssueAssigneeRequest;
use App\Models\Project;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Str;
use Inertia\Inertia;

class IssueAssigneeController extends Controller
{
    public function update(UpdateIssueAssigneeRequest $request, Project $project): RedirectResponse
    {
        $issues = $request->issueIds();

        $project->issues()->whereKey($issues)->update([
            'assignee_id' => $request->filled('assignee_id') ? $request->integer('assignee_id') : null,
        ]);

        if (count($issues) > 1) {
            Inertia::flash('toast', [
                'type' => 'success',
                'message' => 'Assignee changed on '.count($issues).' '.Str::plural('item', count($issues)),
            ]);
        }

        return back();
    }
}
