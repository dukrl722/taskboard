<?php

declare(strict_types = 1);

use App\Enums\Locale;
use App\Models\User;

use function Pest\Laravel\actingAs;
use function Pest\Laravel\assertGuest;

it('updates the profile and clears verification when the email changes', function (): void {
    $user = User::factory()->create();

    actingAs($user)
        ->patch(route('profile.update'), [
            'name' => 'Maria Costa',
            'email' => 'maria@example.com',
        ])
        ->assertSessionHasNoErrors();

    $user->refresh();

    expect($user->name)->toBe('Maria Costa')
        ->and($user->email)->toBe('maria@example.com')
        ->and($user->email_verified_at)->toBeNull();
});

it('keeps the verification when the email is unchanged', function (): void {
    $user = User::factory()->create();

    actingAs($user)
        ->patch(route('profile.update'), [
            'name' => 'Maria Costa',
            'email' => $user->email,
        ])
        ->assertSessionHasNoErrors();

    expect($user->refresh()->email_verified_at)->not->toBeNull();
});

it('stores the email in lowercase', function (): void {
    $user = User::factory()->create();

    actingAs($user)
        ->patch(route('profile.update'), [
            'name' => 'Maria Costa',
            'email' => 'Maria@Example.com',
        ])
        ->assertSessionHasNoErrors();

    expect($user->refresh()->email)->toBe('maria@example.com');
});

it('rejects an email taken by another user regardless of case', function (): void {
    User::factory()->create(['email' => 'taken@example.com']);
    $user = User::factory()->create();

    actingAs($user)
        ->patch(route('profile.update'), [
            'name' => 'Maria Costa',
            'email' => 'Taken@Example.com',
        ])
        ->assertSessionHasErrors('email');
});

it('deletes the account with the correct password', function (): void {
    $user = User::factory()->create();

    actingAs($user)
        ->delete(route('profile.destroy'), ['password' => 'password'])
        ->assertSessionHasNoErrors();

    assertGuest();
    expect($user->fresh())->toBeNull();
});

it('keeps the account when the password is wrong', function (): void {
    $user = User::factory()->create();

    actingAs($user)
        ->delete(route('profile.destroy'), ['password' => 'wrong-password'])
        ->assertSessionHasErrors('password');

    expect($user->fresh())->not->toBeNull();
});

it('saves the job title and team and clears them when left blank', function (): void {
    $user = User::factory()->create();

    actingAs($user)
        ->patch(route('profile.update'), [
            'name' => $user->name,
            'email' => $user->email,
            'job_title' => ' Product designer ',
            'team' => 'Platform',
        ])
        ->assertSessionHasNoErrors();

    expect($user->refresh()->only('job_title', 'team'))->toBe(['job_title' => 'Product designer', 'team' => 'Platform']);

    actingAs($user)->patch(route('profile.update'), ['name' => $user->name, 'email' => $user->email, 'job_title' => '', 'team' => '']);

    expect($user->refresh()->only('job_title', 'team'))->toBe(['job_title' => null, 'team' => null]);
});

it('saves the chosen language and rejects one the app does not offer', function (): void {
    $user = User::factory()->create();

    actingAs($user)
        ->patch(route('profile.update'), ['name' => $user->name, 'email' => $user->email, 'locale' => 'pt_BR'])
        ->assertSessionHasNoErrors();

    expect($user->refresh()->locale)->toBe(Locale::Portuguese);

    actingAs($user)
        ->patch(route('profile.update'), ['name' => $user->name, 'email' => $user->email, 'locale' => 'fr'])
        ->assertSessionHasErrors('locale');

    expect($user->refresh()->locale)->toBe(Locale::Portuguese);
});
