<?php

declare(strict_types = 1);

use App\Models\Project;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('creates a project from the full-page form and lists it', function (): void {
    actingAs(User::factory()->create());

    visit(route('projects.index'))
        ->click('@create-project')
        ->fill('name', 'Field Operations')
        ->assertValue('#key', 'FO')
        ->click('@template-scrum')
        ->click('@create-project-submit')
        ->assertPathIs('/projects')
        ->assertSee('Field Operations')
        ->assertNoJavaScriptErrors();

    expect(Project::query()->where('key', 'FO')->exists())->toBeTrue();
});

it('stars a project and moves it to the top of the list', function (): void {
    actingAs(User::factory()->create());
    Project::factory()->create(['name' => 'Alpha', 'key' => 'ALP']);
    Project::factory()->create(['name' => 'Zulu', 'key' => 'ZUL']);

    visit(route('projects.index'))
        ->click('@star-ZUL')
        ->assertAriaAttribute('@star-ZUL', 'pressed', 'true')
        ->assertScript("document.querySelector('tbody tr [data-test^=open-]').textContent", 'Zulu');
});
