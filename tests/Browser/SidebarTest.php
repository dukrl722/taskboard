<?php

declare(strict_types = 1);

use App\Models\Project;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('opens a starred project and moves between its views', function (): void {
    $user = User::factory()->create();
    $project = Project::factory()->create(['key' => 'OPS', 'name' => 'Operations']);
    $project->starredBy()->attach($user);
    actingAs($user);

    visit(route('projects.index'))
        ->click('@sidebar-project-OPS')
        ->assertPathIs("/projects/{$project->id}/board")
        ->assertSee('Kanban project')
        ->click('@tab-backlog')
        ->assertPathIs("/projects/{$project->id}/backlog")
        ->assertAttribute('@tab-backlog', 'aria-current', 'page')
        ->assertMissing('@tab-access')
        ->assertNoJavaScriptErrors();
});

it('keeps the sidebar collapsed after a reload', function (): void {
    actingAs(User::factory()->create());

    visit(route('projects.index'))
        ->click('@sidebar-toggle')
        ->assertPresent('[data-slot=sidebar][data-state=collapsed]')
        ->refresh()
        ->assertPresent('[data-slot=sidebar][data-state=collapsed]')
        ->assertNoJavaScriptErrors();
});
