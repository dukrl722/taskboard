<?php

declare(strict_types = 1);

use App\Models\User;
use Illuminate\Support\Facades\Storage;

use function Pest\Laravel\actingAs;
use function Pest\Laravel\get;

beforeEach(function (): void {
    config(['filesystems.attachments' => 's3']);
    Storage::fake('s3');
});

it('shows the photo of a person to signed in people', function (): void {
    $person = User::factory()->create(['avatar_path' => 'avatars/1/me.png']);
    Storage::disk('s3')->put('avatars/1/me.png', 'png body');

    actingAs(User::factory()->create())
        ->get(route('users.avatar.show', $person))
        ->assertOk()
        ->assertHeader('X-Content-Type-Options', 'nosniff');
});

it('answers not found for a person without a photo', function (): void {
    actingAs(User::factory()->create())
        ->get(route('users.avatar.show', User::factory()->create()))
        ->assertNotFound();
});

it('hides photos from guests', function (): void {
    get(route('users.avatar.show', User::factory()->create(['avatar_path' => 'avatars/1/me.png'])))
        ->assertRedirect(route('login'));
});
