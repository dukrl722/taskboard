<?php

declare(strict_types = 1);

use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

use function Pest\Laravel\actingAs;

beforeEach(function (): void {
    config(['filesystems.attachments' => 's3']);
    Storage::fake('s3');
});

it('stores a new photo and replaces the previous one', function (): void {
    $user = User::factory()->create();

    actingAs($user)
        ->put(route('avatar.update'), ['avatar' => UploadedFile::fake()->image('me.png', 200, 200)])
        ->assertRedirect(route('profile.edit'));

    $first = $user->refresh()->avatar_path;

    Storage::disk('s3')->assertExists($first);

    actingAs($user)->put(route('avatar.update'), ['avatar' => UploadedFile::fake()->image('me-again.jpg', 200, 200)]);

    expect($user->refresh()->avatar_path)->not->toBe($first)
        ->and($user->avatar_url)->toContain(route('users.avatar.show', $user));

    Storage::disk('s3')->assertMissing($first);
    Storage::disk('s3')->assertExists($user->avatar_path);
});

it('accepts only images up to 5 MB as a photo', function (UploadedFile $file): void {
    $user = User::factory()->create();

    actingAs($user)
        ->put(route('avatar.update'), ['avatar' => $file])
        ->assertSessionHasErrors('avatar');

    expect($user->refresh()->avatar_path)->toBeNull();
})->with([
    'a document' => fn(): UploadedFile => UploadedFile::fake()->create('cv.pdf', 120, 'application/pdf'),
    'an svg' => fn(): UploadedFile => UploadedFile::fake()->create('logo.svg', 4, 'image/svg+xml'),
    'a large image' => fn(): UploadedFile => UploadedFile::fake()->image('big.png', 400, 400)->size(5_121),
]);

it('removes the photo', function (): void {
    $user = User::factory()->create(['avatar_path' => 'avatars/1/me.png']);
    Storage::disk('s3')->put('avatars/1/me.png', 'png');

    actingAs($user)
        ->delete(route('avatar.destroy'))
        ->assertRedirect(route('profile.edit'));

    expect($user->refresh())->avatar_path->toBeNull()->avatar_url->toBeNull();
    Storage::disk('s3')->assertMissing('avatars/1/me.png');
});

it('removes the photo from storage when the account is deleted', function (): void {
    $user = User::factory()->create(['avatar_path' => 'avatars/1/me.png']);
    Storage::disk('s3')->put('avatars/1/me.png', 'png');

    $user->delete();

    Storage::disk('s3')->assertMissing('avatars/1/me.png');
});
