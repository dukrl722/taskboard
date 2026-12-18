<?php

declare(strict_types = 1);

use App\Enums\UserRole;
use App\Models\User;
use Symfony\Component\HttpFoundation\Response;

use function Pest\Laravel\actingAs;

it('makes a member an administrator', function (): void {
    $user = User::factory()->create();

    actingAs(User::factory()->admin()->create())
        ->put(route('admin.users.role.update', $user), ['role' => UserRole::Admin->value])
        ->assertRedirect();

    expect($user->fresh()?->role)->toBe(UserRole::Admin);
});

it('does not let administrators change their own role', function (): void {
    $admin = User::factory()->admin()->create();

    actingAs($admin)
        ->put(route('admin.users.role.update', $admin), ['role' => UserRole::Member->value])
        ->assertStatus(Response::HTTP_FORBIDDEN);
});
