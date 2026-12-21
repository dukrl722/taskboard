<?php

declare(strict_types = 1);

use App\Models\Column;
use App\Models\Issue;
use App\Models\Project;
use App\Models\Release;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('creates a release, adds an item to it and releases it', function (): void {
    actingAs(User::factory()->admin()->create());
    $project = Project::factory()->create(['key' => 'OPS']);
    $issue = Issue::factory()->for(Column::factory()->for($project))->create(['number' => 1]);

    $page = visit(route('projects.releases.index', $project))
        ->assertSee('No releases yet for this project.')
        ->click('@create-release')
        ->type('@release-name', 'v2.0.0')
        ->click('@release-save')
        ->assertSee('v2.0.0 created')
        ->assertSee('Planned');

    $release = Release::query()->sole();

    $page->click('@open-release-v2.0.0')
        ->assertSee('No items in this release yet.')
        ->click('@add-items')
        ->type('@release-search', 'OPS-1')
        ->click('@add-OPS-1')
        ->assertSee('1 item selected')
        ->click('@add-items-submit')
        ->assertSee('1 item added to v2.0.0')
        ->assertSee('0 of 1 done')
        ->click('@publish-release')
        ->assertSee('1 item is not done yet.')
        ->click('@confirm-button')
        ->assertSee('v2.0.0 released')
        ->assertMissing('[data-test="publish-release"]')
        ->click('@remove-OPS-1')
        ->assertSee('No items in this release yet.')
        ->assertNoJavaScriptErrors();

    expect($release->refresh()->released_on)->not->toBeNull();
});
