<?php

declare(strict_types = 1);

use App\Models\Project;
use App\Models\Release;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('releases a version', function (): void {
    $release = Release::factory()->create();

    actingAs(User::factory()->admin()->create())
        ->post(route('projects.releases.publication.store', [$release->project, $release]))
        ->assertSessionHasNoErrors();

    expect($release->refresh()->released_on)->not->toBeNull();
});

it('does not release a version through another project', function (): void {
    $release = Release::factory()->create();

    actingAs(User::factory()->admin()->create())
        ->post(route('projects.releases.publication.store', [Project::factory()->create(), $release]))
        ->assertNotFound();
});
