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
    $issue->releases()->attach($release);

    $page->navigate(route('projects.releases.index', $project))
        ->assertSee('0 of 1 done')
        ->click('@publish-v2.0.0')
        ->assertSee('v2.0.0 released')
        ->assertMissing('[data-test="publish-v2.0.0"]')
        ->assertNoJavaScriptErrors();

    expect($release->refresh()->released_on)->not->toBeNull();
});
