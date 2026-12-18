<?php

declare(strict_types = 1);

use App\Enums\ProjectRole;
use App\Models\Project;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('creates an account with project access and shows its temporary password', function (): void {
    actingAs(User::factory()->admin()->create());
    $project = Project::factory()->create(['name' => 'Mobile App', 'lead_id' => null]);

    visit(route('admin.users.index'))
        ->click('@create-account')
        ->type('@user-name', 'Maria Costa')
        ->type('@user-email', 'maria@example.com')
        ->click("@role-project-{$project->id}-viewer")
        ->click('@user-save')
        ->assertSee('Account created')
        ->assertPresent('@temporary-password')
        ->assertNoJavaScriptErrors();

    $user = User::query()->where('email', 'maria@example.com')->sole();

    expect($project->roleFor($user))->toBe(ProjectRole::Viewer);
});

it('removes an account after confirming', function (): void {
    actingAs(User::factory()->admin()->create());
    $user = User::factory()->create(['name' => 'Daniel Melo']);

    visit(route('admin.users.index'))
        ->click("@remove-user-{$user->id}")
        ->assertSee('Remove Daniel Melo?')
        ->click('@confirm-button')
        ->assertSee('Daniel Melo removed')
        ->assertNoJavaScriptErrors();

    expect($user->fresh())->toBeNull();
});
