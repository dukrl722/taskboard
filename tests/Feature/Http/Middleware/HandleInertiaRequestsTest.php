<?php

declare(strict_types = 1);

use App\Enums\IssueActivityType;
use App\Enums\ProjectAccess;
use App\Models\Issue;
use App\Models\Project;
use App\Models\ProjectMember;
use App\Models\User;
use App\Notifications\IssueActivity;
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
            ->where('sidebar.current', null));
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

it('shares which project is open', function (): void {
    $member = ProjectMember::factory()->create();

    actingAs($member->user)
        ->get(route('projects.backlog.show', $member->project))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page->where('sidebar.current', $member->project->id));
});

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

it('shares the unread notification count and loads the list on request', function (): void {
    $user = User::factory()->create();
    $issue = Issue::factory()->create();
    $user->notify(new IssueActivity(IssueActivityType::Mentioned, $issue, User::factory()->create(), 'Look'));
    $user->notify(new IssueActivity(IssueActivityType::Assigned, $issue, User::factory()->create()));
    $user->notifications()->latest()->first()?->markAsRead();

    actingAs($user)
        ->get(route('projects.index'))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->where('unreadNotifications', 1)
            ->missing('notifications')
            ->reloadOnly('notifications', fn(AssertableInertia $reload): AssertableInertia => $reload
                ->has('notifications', 2)
                ->where('notifications.0.issue.id', $issue->id)));
});
