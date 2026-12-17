<?php

declare(strict_types = 1);

use App\Models\User;

use function Pest\Laravel\assertAuthenticatedAs;

it('signs in from the login card and lands on the dashboard', function (): void {
    $user = User::factory()->create();

    visit(route('login'))
        ->fill('email', $user->email)
        ->fill('password', 'password')
        ->click('@login-button')
        ->assertPathIs('/dashboard')
        ->assertNoJavaScriptErrors();

    assertAuthenticatedAs($user);
});
