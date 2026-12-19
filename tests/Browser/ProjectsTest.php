<?php

declare(strict_types = 1);

use App\Models\Project;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('creates a scrum project from the full-page form and opens its backlog', function (): void {
    actingAs(User::factory()->admin()->create());

    visit(route('projects.index'))
        ->click('@create-project')
        ->fill('name', 'Field Operations')
        ->assertValue('#key', 'FO')
        ->click('@template-scrum')
        ->click('@create-project-submit')
        ->assertPathEndsWith('/backlog')
        ->assertSee('Field Operations created')
        ->assertSee('FO Sprint 1')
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

it('moves between pages and searches every project', function (): void {
    actingAs(User::factory()->create());
    Project::factory()->count(10)->create(['description' => null]);
    Project::factory()->create(['name' => 'Zulu Gateway', 'key' => 'ZUL', 'description' => null]);

    visit(route('projects.index'))
        ->assertDontSee('Zulu Gateway')
        ->click('@pagination-next')
        ->assertSee('Zulu Gateway')
        ->assertQueryStringHas('page', '2')
        ->click('@pagination-page-1')
        ->fill('@project-search', 'zulu')
        ->assertSee('Zulu Gateway')
        ->assertSee('1–1 of 1 project')
        ->assertNoJavaScriptErrors();
});
