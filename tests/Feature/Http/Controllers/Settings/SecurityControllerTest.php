<?php

declare(strict_types = 1);

use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Fortify\Features;

use function Pest\Laravel\actingAs;

it('offers two-factor and passkeys when the features are enabled', function (): void {
    Features::twoFactorAuthentication(['confirm' => true, 'confirmPassword' => true]);
    Features::passkeys(['confirmPassword' => true]);

    actingAs(User::factory()->create())
        ->withSession(['auth.password_confirmed_at' => time()])
        ->get(route('security.edit'))
        ->assertInertia(fn(Assert $page): Assert => $page
            ->where('canManagePasskeys', true)
            ->where('canManageTwoFactor', true)
            ->where('twoFactorEnabled', false));
});

it('hides two-factor and passkeys when the features are disabled', function (): void {
    config(['fortify.features' => []]);

    actingAs(User::factory()->create())
        ->withSession(['auth.password_confirmed_at' => time()])
        ->get(route('security.edit'))
        ->assertInertia(fn(Assert $page): Assert => $page
            ->where('canManagePasskeys', false)
            ->where('canManageTwoFactor', false)
            ->missing('twoFactorEnabled'));
});

it('updates the password', function (): void {
    $user = User::factory()->create();

    actingAs($user)
        ->put(route('user-password.update'), [
            'current_password' => 'password',
            'password' => 'new-password1',
            'password_confirmation' => 'new-password1',
        ])
        ->assertSessionHasNoErrors();

    expect(Hash::check('new-password1', $user->refresh()->password))->toBeTrue();
});

it('keeps the password when the current one is wrong', function (): void {
    $user = User::factory()->create();

    actingAs($user)
        ->put(route('user-password.update'), [
            'current_password' => 'wrong-password',
            'password' => 'new-password1',
            'password_confirmation' => 'new-password1',
        ])
        ->assertSessionHasErrors('current_password');

    expect(Hash::check('password', $user->refresh()->password))->toBeTrue();
});
