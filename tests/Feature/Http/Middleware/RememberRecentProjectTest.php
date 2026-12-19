<?php

declare(strict_types = 1);

use App\Enums\ProjectAccess;
use App\Http\Middleware\RememberRecentProject;
use App\Models\Project;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('remembers the projects a person opens, newest first', function (): void {
    $first = Project::factory()->create();
    $second = Project::factory()->create();

    actingAs(User::factory()->create())
        ->get(route('projects.board.show', $first))
        ->assertSessionHas(RememberRecentProject::SESSION_KEY, [$first->id]);

    $this->get(route('projects.backlog.show', $second))->assertSessionHas(RememberRecentProject::SESSION_KEY, [$second->id, $first->id]);
    $this->get(route('projects.releases.index', $first))->assertSessionHas(RememberRecentProject::SESSION_KEY, [$first->id, $second->id]);
});

it('keeps only the six latest projects', function (): void {
    $projects = Project::factory()->count(7)->create();
    actingAs(User::factory()->create());

    $projects->each(fn(Project $project) => $this->get(route('projects.board.show', $project)));

    $this->get(route('projects.index'))->assertSessionHas(RememberRecentProject::SESSION_KEY, $projects->reverse()->take(6)->pluck('id')->values()->all());
});

it('does not remember a project the person cannot open', function (): void {
    $project = Project::factory()->create(['access' => ProjectAccess::Private]);

    actingAs(User::factory()->create())
        ->get(route('projects.board.show', $project))
        ->assertForbidden()
        ->assertSessionMissing(RememberRecentProject::SESSION_KEY);
});
