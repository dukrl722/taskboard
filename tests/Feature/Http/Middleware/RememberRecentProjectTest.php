<?php

declare(strict_types = 1);

use App\Enums\ProjectAccess;
use App\Models\Project;
use App\Models\User;

use function Pest\Laravel\actingAs;
use function Pest\Laravel\assertDatabaseCount;
use function Pest\Laravel\assertDatabaseHas;
use function Pest\Laravel\freezeTime;
use function Pest\Laravel\travel;

it('records when a person opens a project', function (): void {
    freezeTime();
    $user = User::factory()->create();
    $project = Project::factory()->create();

    actingAs($user)->get(route('projects.board.show', $project))->assertOk();

    assertDatabaseHas('project_visits', ['user_id' => $user->id, 'project_id' => $project->id, 'visited_at' => now()]);
});

it('moves the visit forward when the person opens the project again', function (): void {
    freezeTime();
    $user = User::factory()->create();
    $project = Project::factory()->create();
    actingAs($user)->get(route('projects.board.show', $project));

    travel(5)->minutes();
    $this->get(route('projects.backlog.show', $project));

    assertDatabaseCount('project_visits', 1);
    assertDatabaseHas('project_visits', ['user_id' => $user->id, 'project_id' => $project->id, 'visited_at' => now()]);
});

it('does not record a project the person cannot open', function (): void {
    $project = Project::factory()->create(['access' => ProjectAccess::Private]);

    actingAs(User::factory()->create())->get(route('projects.board.show', $project))->assertForbidden();

    assertDatabaseCount('project_visits', 0);
});
