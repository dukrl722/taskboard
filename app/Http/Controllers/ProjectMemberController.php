<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\AddProjectMembers;
use App\Enums\ProjectRole;
use App\Http\Requests\StoreProjectMemberRequest;
use App\Http\Requests\UpdateProjectMemberRequest;
use App\Models\Project;
use App\Models\ProjectMember;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Str;
use Inertia\Inertia;

class ProjectMemberController extends Controller
{
    public function store(StoreProjectMemberRequest $request, Project $project, AddProjectMembers $addMembers): RedirectResponse
    {
        $role = $request->enum('role', ProjectRole::class) ?? ProjectRole::Member;
        /** @var list<int> $userIds */
        $userIds = $request->array('user_ids');

        $added = $addMembers->handle($project, $userIds, $role);
        $label = Str::lower($role->label());

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $added->count() === 1
                ? "{$added->sole()->name} added as a {$label}"
                : "{$added->count()} people added as ".Str::plural($label),
        ]);

        return back();
    }

    public function update(UpdateProjectMemberRequest $request, Project $project, ProjectMember $membership): RedirectResponse
    {
        $membership->update(['role' => $request->enum('role', ProjectRole::class)]);

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$membership->user->name} is now a ".Str::lower($membership->role->label())]);

        return back();
    }

    public function destroy(Project $project, ProjectMember $membership): RedirectResponse
    {
        $membership->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$membership->user->name} removed from {$project->name}"]);

        return back();
    }
}
