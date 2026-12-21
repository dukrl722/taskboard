<?php

declare(strict_types = 1);

namespace App\Http\Controllers\Admin;

use App\Actions\CreateAccount;
use App\Actions\SyncProjectMemberships;
use App\Enums\ProjectRole;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreUserRequest;
use App\Http\Requests\Admin\UpdateUserRequest;
use App\Models\Project;
use App\Models\ProjectMember;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    private const int PER_PAGE = 10;

    public function index(Request $request): Response|RedirectResponse
    {
        $search = $request->string('search')->trim()->toString();

        $users = User::query()
            ->matching($search)
            ->with(['memberships' => fn($query) => $query->with('project:id,key')->orderBy('project_id')])
            ->orderBy('name')
            ->orderBy('id')
            ->paginate(self::PER_PAGE)
            ->withQueryString();

        if ($users->isEmpty() && $users->currentPage() > 1) {
            return redirect($users->url($users->lastPage()));
        }

        return Inertia::render('admin/users', [
            'users' => $users->through(fn(User $user): array => [
                ...$user->only('id', 'name', 'email', 'job_title', 'team', 'role', 'avatar_url'),
                'projects' => $user->memberships->map(fn(ProjectMember $member): array => [
                    'id' => $member->project_id,
                    'key' => $member->project->key,
                    'role' => $member->role,
                ]),
            ]),
            'search' => $search,
            'projects' => Project::query()->orderBy('id')->get(['id', 'name', 'key', 'color']),
            'userRoles' => array_map(fn(UserRole $role): array => [
                'value' => $role->value,
                'label' => $role->label(),
                'description' => $role->description(),
            ], UserRole::cases()),
            'projectRoles' => array_map(fn(ProjectRole $role): array => [
                'value' => $role->value,
                'label' => $role->label(),
                'description' => $role->description(),
            ], ProjectRole::cases()),
        ]);
    }

    public function store(StoreUserRequest $request, CreateAccount $createAccount): RedirectResponse
    {
        $data = $request->toData();
        $password = Str::password(14, symbols: false);

        $user = $createAccount->handle([
            'name' => $data['name'],
            'email' => $data['email'],
            'role' => $data['role'],
            'password' => $password,
        ], $data['projects']);

        Inertia::flash('account', ['name' => $user->name, 'email' => $user->email, 'password' => $password]);

        return back();
    }

    public function update(UpdateUserRequest $request, User $user, SyncProjectMemberships $syncMemberships): RedirectResponse
    {
        $data = $request->toData();

        DB::transaction(function () use ($user, $data, $syncMemberships): void {
            $user->update(['name' => $data['name'], 'email' => $data['email'], 'role' => $data['role'] ?? $user->role]);

            if ($user->role === UserRole::Member) {
                $syncMemberships->handle($user, $data['projects']);
            }
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Access updated for :name', ['name' => $user->name])]);

        return back();
    }

    public function destroy(User $user): RedirectResponse
    {
        $user->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __(':name removed', ['name' => $user->name])]);

        return back();
    }
}
