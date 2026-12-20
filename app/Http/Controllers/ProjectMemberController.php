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
use Inertia\Inertia;

class ProjectMemberController extends Controller
{
    public function store(StoreProjectMemberRequest $request, Project $project, AddProjectMembers $addMembers): RedirectResponse
    {
        $role = $request->enum('role', ProjectRole::class) ?? ProjectRole::Member;
        /** @var list<int> $userIds */
        $userIds = $request->array('user_ids');

        $added = $addMembers->handle($project, $userIds, $role);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $added->count() === 1
                ? __(match ($role) {
                    ProjectRole::Viewer => ':name added as a viewer',
                    ProjectRole::Member => ':name added as a member',
                    ProjectRole::Admin => ':name added as a project admin',
                }, ['name' => $added->sole()->name])
                : __(match ($role) {
                    ProjectRole::Viewer => ':count people added as viewers',
                    ProjectRole::Member => ':count people added as members',
                    ProjectRole::Admin => ':count people added as project admins',
                }, ['count' => $added->count()]),
        ]);

        return back();
    }

    public function update(UpdateProjectMemberRequest $request, Project $project, ProjectMember $membership): RedirectResponse
    {
        $membership->update(['role' => $request->enum('role', ProjectRole::class)]);

        Inertia::flash('toast', ['type' => 'success', 'message' => __(match ($membership->role) {
            ProjectRole::Viewer => ':name is now a viewer',
            ProjectRole::Member => ':name is now a member',
            ProjectRole::Admin => ':name is now a project admin',
        }, ['name' => $membership->user->name])]);

        return back();
    }

    public function destroy(Project $project, ProjectMember $membership): RedirectResponse
    {
        $membership->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __(':name removed from :project', ['name' => $membership->user->name, 'project' => $project->name])]);

        return back();
    }
}
