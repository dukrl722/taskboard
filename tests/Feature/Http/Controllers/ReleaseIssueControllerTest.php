<?php

declare(strict_types = 1);

use App\Models\Issue;
use App\Models\Release;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('adds items to a release and keeps their other releases', function (): void {
    $issue = Issue::factory()->create();
    $project = $issue->project;
    $release = Release::factory()->for($project)->create();
    $other = Release::factory()->for($project)->create();
    $issue->releases()->attach($other);

    actingAs(User::factory()->create())
        ->post(route('projects.releases.issues.store', [$project, $release]), ['issues' => [$issue->id]])
        ->assertSessionHasNoErrors();

    expect($issue->releases()->pluck('releases.id')->sort()->values()->all())->toBe([$release->id, $other->id])
        ->and($issue->history()->where('field', 'releases')->exists())->toBeTrue();
});

it('rejects an item of another project', function (): void {
    $release = Release::factory()->create();

    actingAs(User::factory()->create())
        ->post(route('projects.releases.issues.store', [$release->project, $release]), ['issues' => [Issue::factory()->create()->id]])
        ->assertSessionHasErrors('issues.0');

    expect($release->issues()->exists())->toBeFalse();
});

it('removes an item from a release and keeps its other releases', function (): void {
    $issue = Issue::factory()->create();
    $release = Release::factory()->for($issue->project)->create();
    $other = Release::factory()->for($issue->project)->create();
    $issue->releases()->attach([$release->id, $other->id]);

    actingAs(User::factory()->create())
        ->delete(route('projects.releases.issues.destroy', [$issue->project, $release, $issue]))
        ->assertSessionHasNoErrors();

    expect($issue->releases()->pluck('releases.id')->all())->toBe([$other->id]);
});

it('changes the items of a released release', function (): void {
    $issue = Issue::factory()->create();
    $release = Release::factory()->for($issue->project)->released()->create();
    $issue->releases()->attach($release);
    $candidate = Issue::factory()->for($issue->column)->create();
    $user = User::factory()->create();

    actingAs($user)
        ->post(route('projects.releases.issues.store', [$issue->project, $release]), ['issues' => [$candidate->id]])
        ->assertSessionHasNoErrors();

    actingAs($user)
        ->delete(route('projects.releases.issues.destroy', [$issue->project, $release, $issue]))
        ->assertSessionHasNoErrors();

    expect($release->issues()->pluck('issues.id')->all())->toBe([$candidate->id]);
});
