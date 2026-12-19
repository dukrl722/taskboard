<?php

declare(strict_types = 1);

use App\Models\Project;
use App\Models\ProjectMember;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('opens a starred project and moves between its view tabs', function (): void {
    $user = User::factory()->create();
    $project = Project::factory()->create(['key' => 'OPS', 'name' => 'Operations']);
    $project->starredBy()->attach($user);
    actingAs($user);

    visit(route('projects.index'))
        ->click('@sidebar-project-OPS')
        ->assertPathIs("/projects/{$project->id}/board")
        ->assertAttribute('@tab-board', 'aria-current', 'page')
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

it('scrolls the project tabs sideways on a phone instead of squeezing them', function (): void {
    $member = ProjectMember::factory()->admin()->create();
    actingAs($member->user);

    visit(route('projects.access.show', $member->project))
        ->on()->mobile()
        ->assertVisible('@tab-access')
        ->assertScript("(() => { const nav = document.querySelector('[aria-label=\"Project views\"]'); return nav.scrollWidth > nav.clientWidth && nav.scrollLeft > 0 })()", true)
        ->assertNoJavaScriptErrors();
});
