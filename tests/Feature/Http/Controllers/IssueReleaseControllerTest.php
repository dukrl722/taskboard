<?php

declare(strict_types = 1);

use App\Models\Issue;
use App\Models\Release;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('sets the fix versions of an issue', function (): void {
    $issue = Issue::factory()->create();
    $release = Release::factory()->for($issue->project)->create();

    actingAs(User::factory()->create())
        ->put(route('projects.issues.releases.update', [$issue->project, $issue]), ['releases' => [$release->id]])
        ->assertSessionHasNoErrors();

    expect($issue->releases()->pluck('id')->all())->toBe([$release->id]);
});

it('rejects a release of another project', function (): void {
    $issue = Issue::factory()->create();

    actingAs(User::factory()->create())
        ->put(route('projects.issues.releases.update', [$issue->project, $issue]), ['releases' => [Release::factory()->create()->id]])
        ->assertSessionHasErrors('releases.0');

    expect($issue->releases()->exists())->toBeFalse();
});
