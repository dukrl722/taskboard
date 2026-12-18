<?php

declare(strict_types = 1);

use App\Models\User;

use function Pest\Laravel\actingAs;

it('saves the job title and team from the profile settings', function (): void {
    $user = User::factory()->create();
    actingAs($user);

    visit(route('profile.edit'))
        ->type('job_title', 'Product designer')
        ->click('@reset-profile-button')
        ->assertValue('job_title', '')
        ->type('job_title', 'Product designer')
        ->type('team', 'Platform')
        ->click('@update-profile-button')
        ->assertSee('Profile updated.')
        ->assertNoJavaScriptErrors();

    expect($user->refresh()->only('job_title', 'team'))->toBe(['job_title' => 'Product designer', 'team' => 'Platform']);
});
