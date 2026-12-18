<?php

declare(strict_types = 1);

use App\Models\User;

it('asks to accept the terms before signing up', function (): void {
    visit(route('register'))
        ->type('name', 'Maria Costa')
        ->type('email', 'maria@example.com')
        ->type('password', 'secret123')
        ->click('@register-user-button')
        ->assertSee('Accept the terms to create your account.')
        ->click('@register-terms')
        ->type('password', 'secret123')
        ->click('@register-user-button')
        ->assertPathIs('/email/verify')
        ->assertNoJavaScriptErrors();

    expect(User::query()->where('email', 'maria@example.com')->exists())->toBeTrue();
});
