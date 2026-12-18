<?php

declare(strict_types = 1);

use App\Actions\PublishRelease;
use App\Models\Release;
use Illuminate\Validation\ValidationException;

use function Pest\Laravel\freezeTime;

it('marks the release as released today', function (): void {
    freezeTime();
    $release = Release::factory()->create();

    resolve(PublishRelease::class)->handle($release);

    expect($release->refresh()->released_on?->toDateString())->toBe(today()->toDateString());
});

it('refuses to release a version twice', function (): void {
    $release = Release::factory()->released()->create();

    resolve(PublishRelease::class)->handle($release);
})->throws(ValidationException::class);
