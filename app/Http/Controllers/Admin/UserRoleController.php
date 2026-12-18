<?php

declare(strict_types = 1);

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateUserRoleRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;

class UserRoleController extends Controller
{
    public function update(UpdateUserRoleRequest $request, User $user): RedirectResponse
    {
        $user->update(['role' => $request->enum('role', UserRole::class)]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $user->isAdmin() ? "{$user->name} is now an administrator" : "{$user->name} is now a member",
        ]);

        return back();
    }
}
