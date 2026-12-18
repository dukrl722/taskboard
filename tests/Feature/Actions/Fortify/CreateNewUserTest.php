<?php

declare(strict_types = 1);

use App\Models\User;

use function Pest\Laravel\assertAuthenticated;
use function Pest\Laravel\post;

it('registers a new user', function (): void {
    post(route('register.store'), [
        'name' => 'Maria Costa',
        'email' => 'maria@example.com',
        'password' => 'secret123',
        'terms' => '1',
    ])->assertSessionHasNoErrors();

    assertAuthenticated();
    expect(User::query()->where('email', 'maria@example.com')->exists())->toBeTrue();
});

it('rejects an email that is already registered regardless of case', function (): void {
    User::factory()->create(['email' => 'maria@example.com']);

    post(route('register.store'), [
        'name' => 'Maria Costa',
        'email' => 'Maria@Example.com',
        'password' => 'secret123',
        'terms' => '1',
    ])->assertSessionHasErrors('email');

    expect(User::query()->count())->toBe(1);
});

it('rejects a password without a number', function (): void {
    post(route('register.store'), [
        'name' => 'Maria Costa',
        'email' => 'maria@example.com',
        'password' => 'onlyletters',
        'terms' => '1',
    ])->assertSessionHasErrors('password');

    expect(User::query()->count())->toBe(0);
});

it('requires accepting the terms', function (): void {
    post(route('register.store'), [
        'name' => 'Maria Costa',
        'email' => 'maria@example.com',
        'password' => 'secret123',
    ])->assertSessionHasErrors('terms');

    expect(User::query()->count())->toBe(0);
});
