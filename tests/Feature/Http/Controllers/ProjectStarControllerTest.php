<?php

declare(strict_types = 1);

use App\Models\Project;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('stars a project once even when starred twice', function (): void {
    $user = User::factory()->create();
    $project = Project::factory()->create();

    actingAs($user)->post(route('projects.star.store', $project));
    actingAs($user)->post(route('projects.star.store', $project));

    expect($project->starredBy()->whereKey($user->id)->count())->toBe(1);
});

it('unstars a project without touching other users stars', function (): void {
    $user = User::factory()->create();
    $other = User::factory()->create();
    $project = Project::factory()->create();
    $project->starredBy()->attach([$user->id, $other->id]);

    actingAs($user)->delete(route('projects.star.destroy', $project));

    expect($project->starredBy()->pluck('users.id')->all())->toBe([$other->id]);
});
