<?php

declare(strict_types = 1);

use App\Enums\ProjectRole;
use App\Models\ProjectMember;
use App\Models\User;
use Symfony\Component\HttpFoundation\Response;

use function Pest\Laravel\actingAs;

it('adds several people with one role and skips administrators and existing members', function (): void {
    $manager = ProjectMember::factory()->admin()->create();
    $existing = ProjectMember::factory()->for($manager->project)->create();
    $people = User::factory()->count(2)->create();
    $admin = User::factory()->admin()->create();

    actingAs($manager->user)
        ->post(route('projects.members.store', $manager->project), [
            'user_ids' => [...$people->modelKeys(), $admin->id, $existing->user_id],
            'role' => ProjectRole::Viewer->value,
        ])
        ->assertRedirect();

    expect($manager->project->memberships()->where('role', ProjectRole::Viewer)->pluck('user_id')->all())->toEqualCanonicalizing($people->modelKeys())
        ->and($existing->fresh()?->role)->toBe(ProjectRole::Member);
});

it('changes the role of a member', function (): void {
    $manager = ProjectMember::factory()->admin()->create();
    $member = ProjectMember::factory()->for($manager->project)->create();

    actingAs($manager->user)
        ->put(route('projects.members.update', [$manager->project, $member]), ['role' => ProjectRole::Admin->value])
        ->assertRedirect();

    expect($member->fresh()?->role)->toBe(ProjectRole::Admin);
});

it('removes a member from the project', function (): void {
    $manager = ProjectMember::factory()->admin()->create();
    $member = ProjectMember::factory()->for($manager->project)->create();

    actingAs($manager->user)
        ->delete(route('projects.members.destroy', [$manager->project, $member]))
        ->assertRedirect();

    expect($member->fresh())->toBeNull();
});

it('does not let a project admin remove themselves', function (): void {
    $manager = ProjectMember::factory()->admin()->create();

    actingAs($manager->user)
        ->delete(route('projects.members.destroy', [$manager->project, $manager]))
        ->assertStatus(Response::HTTP_FORBIDDEN);
});

it('does not reach a membership through another project', function (): void {
    $manager = ProjectMember::factory()->admin()->create();
    $elsewhere = ProjectMember::factory()->create();

    actingAs(User::factory()->admin()->create())
        ->delete(route('projects.members.destroy', [$manager->project, $elsewhere]))
        ->assertNotFound();
});
