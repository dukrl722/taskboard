<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Enums\ProjectAccess;
use App\Enums\ProjectRole;
use App\Enums\UserRole;
use App\Http\Requests\UpdateProjectAccessRequest;
use App\Models\Project;
use App\Models\ProjectMember;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class ProjectAccessController extends Controller
{
    public function show(Project $project): Response
    {
        $members = $project->memberships()->with('user:id,name,email,job_title,avatar_path')->get()
            ->sortBy(fn(ProjectMember $member): string => $member->user->name)
            ->values();

        return Inertia::render('projects/access', [
            'project' => $project->only('id', 'name', 'key', 'template', 'access'),
            'members' => $members->map(fn(ProjectMember $member): array => [
                'id' => $member->id,
                'role' => $member->role,
                'user' => $member->user->only('id', 'name', 'email', 'job_title', 'avatar_url'),
            ]),
            'candidates' => User::query()
                ->where('role', UserRole::Member)
                ->whereKeyNot($members->pluck('user_id'))
                ->orderBy('name')
                ->get(['id', 'name', 'email', 'job_title', 'avatar_path']),
            'administrators' => User::query()->where('role', UserRole::Admin)->orderBy('name')->pluck('name'),
            'accesses' => array_map(fn(ProjectAccess $access): array => [
                'value' => $access->value,
                'label' => $access->label(),
                'description' => $access->description(),
            ], ProjectAccess::cases()),
            'projectRoles' => array_map(fn(ProjectRole $role): array => [
                'value' => $role->value,
                'label' => $role->label(),
                'description' => $role->description(),
            ], ProjectRole::cases()),
        ]);
    }

    public function update(UpdateProjectAccessRequest $request, Project $project): RedirectResponse
    {
        $project->update(['access' => $request->enum('access', ProjectAccess::class)]);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('General access is now :access', ['access' => $project->access->label()])]);

        return back();
    }
}
