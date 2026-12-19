<?php

declare(strict_types = 1);

use App\Enums\ProjectAccess;
use App\Models\Project;
use App\Models\ProjectMember;
use App\Models\User;
use Inertia\Testing\AssertableInertia;

use function Pest\Laravel\actingAs;
use function Pest\Laravel\withUnencryptedCookie;

it('shares the starred projects the person can still open', function (): void {
    $user = User::factory()->create();
    $open = Project::factory()->create(['name' => 'Billing']);
    $hidden = Project::factory()->create(['access' => ProjectAccess::Private]);
    Project::factory()->create();
    $open->starredBy()->attach($user);
    $hidden->starredBy()->attach($user);

    actingAs($user)
        ->get(route('projects.index'))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->has('sidebar.starred', 1)
            ->where('sidebar.starred.0', $open->only('id', 'name', 'key', 'color'))
            ->where('sidebar.project', null));
});

it('shares the recent projects the person can open that are not starred, newest first', function (): void {
    $user = User::factory()->create();
    [$first, $second, $third, $fourth, $starred] = Project::factory()->count(5)->create();
    $hidden = Project::factory()->create(['access' => ProjectAccess::Private]);
    $starred->starredBy()->attach($user);
    collect([$first, $second, $third, $fourth, $starred, $hidden])->each(fn(Project $project, int $minutes) => $user
        ->visitedProjects()
        ->attach($project, ['visited_at' => now()->addMinutes($minutes)]));

    actingAs($user)
        ->get(route('projects.index'))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->has('sidebar.recent', 3)
            ->where('sidebar.recent.0.id', $fourth->id)
            ->where('sidebar.recent.1.id', $third->id)
            ->where('sidebar.recent.2.id', $second->id));
});

it('shares the open project and whether the person manages it', function (bool $manager): void {
    $member = $manager ? ProjectMember::factory()->admin()->create() : ProjectMember::factory()->create();

    actingAs($member->user)
        ->get(route('projects.backlog.show', $member->project))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->where('sidebar.project.id', $member->project->id)
            ->where('sidebar.project.template', $member->project->template->value)
            ->where('sidebar.project.can.manage', $manager));
})->with([true, false]);

it('opens the sidebar unless the person collapsed it', function (?string $cookie, bool $open): void {
    $request = actingAs(User::factory()->create());

    if ($cookie !== null) {
        $request = withUnencryptedCookie('sidebar_state', $cookie);
    }

    $request->get(route('projects.index'))->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page->where('sidebarOpen', $open));
})->with([
    'no cookie' => [null, true],
    'expanded' => ['true', true],
    'collapsed' => ['false', false],
]);
