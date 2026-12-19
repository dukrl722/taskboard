<?php

declare(strict_types = 1);

use App\Enums\ProjectRole;
use App\Enums\UserRole;
use App\Models\Project;
use App\Models\ProjectMember;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Inertia\Support\SessionKey;
use Inertia\Testing\AssertableInertia;
use Symfony\Component\HttpFoundation\Response;

use function Pest\Laravel\actingAs;

it('lists people with the projects they were added to', function (): void {
    $member = ProjectMember::factory()->viewer()->for(Project::factory()->state(['lead_id' => null]))->create(['user_id' => User::factory()->state(['name' => 'Ana'])]);

    actingAs(User::factory()->admin()->create(['name' => 'Zoe']))
        ->get(route('admin.users.index'))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->component('admin/users')
            ->where('users.data.0.id', $member->user_id)
            ->where('users.data.0.projects.0.id', $member->project_id)
            ->where('users.data.0.projects.0.role', ProjectRole::Viewer->value)
            ->has('projects', 1));
});

it('lists people in pages of ten', function (): void {
    User::factory()->count(10)->create();

    actingAs(User::factory()->admin()->create())
        ->get(route('admin.users.index', ['page' => 2]))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->has('users.data', 1)
            ->where('users.current_page', 2)
            ->where('users.total', 11));
});

it('searches people by name or email across every page', function (): void {
    User::factory()->count(12)->create();
    $byName = User::factory()->create(['name' => 'Quirina Souza', 'email' => 'q.souza@example.com']);
    $byEmail = User::factory()->create(['name' => 'Daniel Melo', 'email' => 'quirina.team@example.com']);

    actingAs(User::factory()->admin()->create(['name' => 'Zoe']))
        ->get(route('admin.users.index', ['search' => 'quirina']))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->where('search', 'quirina')
            ->has('users.data', 2)
            ->where('users.data.0.id', $byEmail->id)
            ->where('users.data.1.id', $byName->id));
});

it('goes back to the last page when the current one no longer has people', function (): void {
    User::factory()->count(10)->create();

    actingAs(User::factory()->admin()->create())
        ->get(route('admin.users.index', ['page' => 5]))
        ->assertRedirect(route('admin.users.index', ['page' => 2]));
});

it('keeps people who are not administrators out', function (): void {
    actingAs(User::factory()->create())
        ->get(route('admin.users.index'))
        ->assertStatus(Response::HTTP_FORBIDDEN);
});

it('creates a verified account with a temporary password and project access', function (): void {
    $project = Project::factory()->create();

    actingAs(User::factory()->admin()->create())
        ->post(route('admin.users.store'), [
            'name' => 'Maria Costa',
            'email' => 'Maria@Example.com',
            'role' => UserRole::Member->value,
            'projects' => [['id' => $project->id, 'role' => ProjectRole::Member->value]],
        ])
        ->assertRedirect()
        ->assertInertiaFlash('account.email', 'maria@example.com');

    $user = User::query()->where('email', 'maria@example.com')->sole();
    $password = data_get(session(SessionKey::FLASH_DATA), 'account.password');

    expect($user->hasVerifiedEmail())->toBeTrue()
        ->and(Hash::check((string) $password, $user->password))->toBeTrue()
        ->and($project->roleFor($user))->toBe(ProjectRole::Member);
});

it('does not give an administrator project roles', function (): void {
    $project = Project::factory()->create();

    actingAs(User::factory()->admin()->create())
        ->post(route('admin.users.store'), [
            'name' => 'Maria Costa',
            'email' => 'maria@example.com',
            'role' => UserRole::Admin->value,
            'projects' => [['id' => $project->id, 'role' => ProjectRole::Viewer->value]],
        ]);

    expect(ProjectMember::query()->exists())->toBeFalse();
});

it('rejects an email that another account uses', function (): void {
    User::factory()->create(['email' => 'taken@example.com']);

    actingAs(User::factory()->admin()->create())
        ->post(route('admin.users.store'), ['name' => 'Taken', 'email' => 'taken@example.com', 'role' => UserRole::Member->value])
        ->assertSessionHasErrors('email');
});

it('updates the details and project access of an account', function (): void {
    $kept = ProjectMember::factory()->create();
    $removed = ProjectMember::factory()->for($kept->user)->create();
    $added = Project::factory()->create();

    actingAs(User::factory()->admin()->create())
        ->put(route('admin.users.update', $kept->user), [
            'name' => 'New Name',
            'email' => $kept->user->email,
            'role' => UserRole::Member->value,
            'projects' => [
                ['id' => $kept->project_id, 'role' => ProjectRole::Admin->value],
                ['id' => $added->id, 'role' => ProjectRole::Viewer->value],
            ],
        ])
        ->assertRedirect();

    expect($kept->user->fresh()?->name)->toBe('New Name')
        ->and($kept->fresh()?->role)->toBe(ProjectRole::Admin)
        ->and($removed->fresh())->toBeNull()
        ->and($added->roleFor($kept->user))->toBe(ProjectRole::Viewer);
});

it('keeps the role of an administrator who edits their own account', function (): void {
    $admin = User::factory()->admin()->create();

    actingAs($admin)->put(route('admin.users.update', $admin), [
        'name' => $admin->name,
        'email' => $admin->email,
        'role' => UserRole::Member->value,
    ]);

    expect($admin->fresh()?->role)->toBe(UserRole::Admin);
});

it('removes an account', function (): void {
    $user = User::factory()->create();

    actingAs(User::factory()->admin()->create())
        ->delete(route('admin.users.destroy', $user))
        ->assertRedirect();

    expect($user->fresh())->toBeNull();
});

it('does not let an administrator remove their own account', function (): void {
    $admin = User::factory()->admin()->create();

    actingAs($admin)
        ->delete(route('admin.users.destroy', $admin))
        ->assertStatus(Response::HTTP_FORBIDDEN);
});
