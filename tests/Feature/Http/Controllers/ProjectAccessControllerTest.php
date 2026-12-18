<?php

declare(strict_types = 1);

use App\Enums\ProjectAccess;
use App\Models\Project;
use App\Models\ProjectMember;
use App\Models\User;
use Inertia\Testing\AssertableInertia;
use Symfony\Component\HttpFoundation\Response;

use function Pest\Laravel\actingAs;

it('lists the members and only the people who can still be added', function (): void {
    $member = ProjectMember::factory()->admin()->for(Project::factory()->state(['lead_id' => null]))->create();
    $candidate = User::factory()->create();
    User::factory()->admin()->create();

    actingAs($member->user)
        ->get(route('projects.access.show', $member->project))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->component('projects/access')
            ->has('members', 1)
            ->where('members.0.user.id', $member->user_id)
            ->has('candidates', 1)
            ->where('candidates.0.id', $candidate->id)
            ->has('administrators', 1));
});

it('keeps members who do not manage the project out', function (): void {
    $member = ProjectMember::factory()->create();

    actingAs($member->user)
        ->get(route('projects.access.show', $member->project))
        ->assertStatus(Response::HTTP_FORBIDDEN);
});

it('changes the general access of the project', function (): void {
    $member = ProjectMember::factory()->admin()->create();

    actingAs($member->user)
        ->put(route('projects.access.update', $member->project), ['access' => ProjectAccess::Limited->value])
        ->assertRedirect();

    expect($member->project->fresh()?->access)->toBe(ProjectAccess::Limited);
});
