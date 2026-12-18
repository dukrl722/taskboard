<?php

declare(strict_types = 1);

use App\Models\Project;
use App\Models\ProjectMember;
use App\Models\User;
use Symfony\Component\HttpFoundation\Response;

use function Pest\Laravel\actingAs;

it('plans a new sprint', function (): void {
    $project = Project::factory()->create();

    actingAs(User::factory()->admin()->create())
        ->post(route('projects.sprints.store', $project))
        ->assertRedirect();

    expect($project->sprints()->sole()->name)->toBe('Sprint 1');
});

it('does not let a member plan sprints', function (): void {
    $member = ProjectMember::factory()->create();

    actingAs($member->user)
        ->post(route('projects.sprints.store', $member->project))
        ->assertStatus(Response::HTTP_FORBIDDEN);
});
