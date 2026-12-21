<?php

declare(strict_types = 1);

use App\Models\Column;
use App\Models\Issue;
use App\Models\Project;
use App\Models\Release;
use App\Models\User;
use Inertia\Testing\AssertableInertia;

use function Pest\Laravel\actingAs;

it('lists open releases by due date before the released ones', function (): void {
    $project = Project::factory()->create();
    $released = Release::factory()->for($project)->released()->create();
    $later = Release::factory()->for($project)->create(['due_on' => '2027-02-01']);
    $sooner = Release::factory()->for($project)->create(['due_on' => '2027-01-01']);
    $issue = Issue::factory()->for(Column::factory()->for($project))->create();
    $sooner->issues()->attach($issue);

    actingAs(User::factory()->create())
        ->get(route('projects.releases.index', $project))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->component('projects/releases')
            ->where('releases.0.id', $sooner->id)
            ->where('releases.0.issues.0.id', $issue->id)
            ->where('releases.1.id', $later->id)
            ->where('releases.2.id', $released->id)
            ->where('releases.2.status', 'released'));
});

it('creates a release with a unique name within the project', function (): void {
    $project = Project::factory()->create();
    $user = User::factory()->admin()->create();

    actingAs($user)
        ->post(route('projects.releases.store', $project), ['name' => ' v2.0.0 ', 'due_on' => '2027-03-01'])
        ->assertSessionHasNoErrors();

    actingAs($user)
        ->post(route('projects.releases.store', $project), ['name' => 'v2.0.0'])
        ->assertSessionHasErrors('name');

    expect($project->releases()->sole())
        ->name->toBe('v2.0.0')
        ->due_on->toDateString()->toBe('2027-03-01');
});

it('shows a release with its items and the items that can be added', function (): void {
    $issue = Issue::factory()->create();
    $project = $issue->project;
    $candidate = Issue::factory()->for($issue->column)->create();
    $release = Release::factory()->for($project)->create();
    $release->issues()->attach($issue);

    actingAs(User::factory()->create())
        ->get(route('projects.releases.show', [$project, $release]))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->component('projects/release')
            ->where('release.id', $release->id)
            ->where('release.issues.0.id', $issue->id)
            ->has('candidates', 1)
            ->where('candidates.0.id', $candidate->id));
});

it('does not show a release of another project', function (): void {
    $project = Project::factory()->create();

    actingAs(User::factory()->create())
        ->get(route('projects.releases.show', [$project, Release::factory()->create()]))
        ->assertNotFound();
});
