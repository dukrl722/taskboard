<?php

declare(strict_types = 1);

use App\Enums\Locale;
use App\Enums\ProjectAccess;
use App\Enums\ProjectManagement;
use App\Enums\ProjectRole;
use App\Enums\ProjectTemplate;
use App\Models\Column;
use App\Models\Issue;
use App\Models\Project;
use App\Models\ProjectMember;
use App\Models\Sprint;
use App\Models\User;
use Inertia\Testing\AssertableInertia;
use Symfony\Component\HttpFoundation\Response;

use function Pest\Laravel\actingAs;

it('lists the projects the user starred before the others', function (): void {
    $user = User::factory()->create();
    Project::factory()->create(['name' => 'Alpha']);
    $starred = Project::factory()->create(['name' => 'Zulu']);
    $starred->starredBy()->attach($user);

    actingAs($user)
        ->get(route('projects.index'))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->component('projects/index')
            ->where('projects.data.0.name', 'Zulu')
            ->where('projects.data.0.starred', true)
            ->where('projects.data.1.name', 'Alpha')
            ->where('projects.data.1.starred', false));
});

it('keeps the projects in creation order within starred and unstarred', function (): void {
    $user = User::factory()->create();
    $first = Project::factory()->create(['name' => 'Zulu']);
    $second = Project::factory()->create(['name' => 'Alpha']);
    $first->starredBy()->attach($user);
    $second->starredBy()->attach($user);

    actingAs($user)
        ->get(route('projects.index'))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->where('projects.data.0.name', 'Zulu')
            ->where('projects.data.1.name', 'Alpha'));
});

it('ignores stars from other users', function (): void {
    $project = Project::factory()->create();
    $project->starredBy()->attach(User::factory()->create());

    actingAs(User::factory()->create())
        ->get(route('projects.index'))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->where('projects.data.0.starred', false));
});

it('counts the issues that are not done yet', function (): void {
    $column = Column::factory()->create();
    Issue::factory()->for($column)->count(2)->create();
    Issue::factory()->for(Column::factory()->for($column->project)->done())->create();

    actingAs(User::factory()->create())
        ->get(route('projects.index'))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->where('projects.data.0.open', 2));
});

it('shows the active sprint with its points done', function (): void {
    $sprint = Sprint::factory()->active()->create(['name' => 'Sprint 14']);
    $todo = Column::factory()->for($sprint->project)->create();
    $done = Column::factory()->for($sprint->project)->done()->create();
    Issue::factory()->for($todo)->for($sprint)->create(['points' => 5]);
    Issue::factory()->for($done)->for($sprint)->create(['points' => 3]);
    Issue::factory()->for($done)->create(['points' => 8]);

    actingAs(User::factory()->create())
        ->get(route('projects.index'))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->where('projects.data.0.sprint.name', 'Sprint 14')
            ->where('projects.data.0.sprint.points', 8)
            ->where('projects.data.0.sprint.done', 3));
});

it('creates a project from the form', function (): void {
    $user = User::factory()->admin()->create();
    $lead = User::factory()->create();

    actingAs($user)
        ->post(route('projects.store'), [
            'name' => 'Mobile App',
            'key' => 'app',
            'management' => ProjectManagement::Company->value,
            'access' => ProjectAccess::Private->value,
            'template' => ProjectTemplate::Scrum->value,
            'lead_id' => $lead->id,
        ])
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('projects.backlog.show', Project::query()->sole()));

    $project = Project::query()->sole();

    expect($project)
        ->name->toBe('Mobile App')
        ->key->toBe('APP')
        ->management->toBe(ProjectManagement::Company)
        ->access->toBe(ProjectAccess::Private)
        ->template->toBe(ProjectTemplate::Scrum)
        ->lead_id->toBe($lead->id);
});

it('names the columns of a new project in the language of its creator', function (Locale $locale, array $names): void {
    actingAs(User::factory()->admin()->create(['locale' => $locale]))
        ->post(route('projects.store'), [
            'name' => 'Field Ops',
            'key' => 'FO',
            'management' => ProjectManagement::Team->value,
            'access' => ProjectAccess::Open->value,
            'template' => ProjectTemplate::Kanban->value,
        ])
        ->assertSessionHasNoErrors();

    expect(Project::query()->sole()->columns()->orderBy('position')->pluck('name')->all())->toBe($names);
})->with([
    'english' => [Locale::English, ['To Do', 'In Progress', 'In Review', 'Change Request', 'QA', 'Done']],
    'portuguese' => [Locale::Portuguese, ['A fazer', 'Em andamento', 'Em revisão', 'Ajustes solicitados', 'QA', 'Concluído']],
    'spanish' => [Locale::Spanish, ['Por hacer', 'En curso', 'En revisión', 'Cambios solicitados', 'QA', 'Listo']],
]);

it('opens the board of a new kanban project', function (): void {
    actingAs(User::factory()->admin()->create())
        ->post(route('projects.store'), [
            'name' => 'Field Ops',
            'key' => 'FO',
            'management' => ProjectManagement::Team->value,
            'access' => ProjectAccess::Open->value,
            'template' => ProjectTemplate::Kanban->value,
        ])
        ->assertRedirect(route('projects.board.show', Project::query()->sole()));
});

it('sends the creator to the code host to link the repository of a new project', function (): void {
    config(['services.gitlab.client_id' => 'test-client', 'services.gitlab.client_secret' => 'test-secret']);

    actingAs(User::factory()->admin()->create())
        ->post(route('projects.store'), [
            'name' => 'Partner API',
            'key' => 'PA',
            'management' => ProjectManagement::Team->value,
            'access' => ProjectAccess::Open->value,
            'template' => ProjectTemplate::Kanban->value,
            'code_host' => 'gitlab',
            'repository' => 'https://gitlab.com/acme/backend/partner-api.git',
        ])
        ->assertRedirectContains('https://gitlab.com/oauth/authorize')
        ->assertSessionHas('code_host_authorization.repository', 'acme/backend/partner-api')
        ->assertSessionHas('code_host_authorization.project_id', Project::query()->sole()->id);
});

it('connects a new project without a repository so one can be picked afterwards', function (): void {
    config(['services.github.client_id' => 'test-client', 'services.github.client_secret' => 'test-secret']);

    actingAs(User::factory()->admin()->create())
        ->post(route('projects.store'), [
            'name' => 'Field Ops',
            'key' => 'FO',
            'management' => ProjectManagement::Team->value,
            'access' => ProjectAccess::Open->value,
            'template' => ProjectTemplate::Kanban->value,
            'code_host' => 'github',
            'repository' => '',
        ])
        ->assertRedirectContains('https://github.com/login/oauth/authorize')
        ->assertSessionHas('code_host_authorization', fn(array $authorization): bool => $authorization['repository'] === null);
});

it('rejects a key that another project already uses', function (): void {
    Project::factory()->create(['key' => 'APP']);

    actingAs(User::factory()->admin()->create())
        ->post(route('projects.store'), [
            'name' => 'Another App',
            'key' => 'app',
            'management' => ProjectManagement::Team->value,
            'access' => ProjectAccess::Open->value,
            'template' => ProjectTemplate::Kanban->value,
        ])
        ->assertSessionHasErrors('key');

    expect(Project::query()->count())->toBe(1);
});

it('rejects a key that is not 2 to 6 letters or numbers starting with a letter', function (string $key): void {
    actingAs(User::factory()->admin()->create())
        ->post(route('projects.store'), [
            'name' => 'Mobile App',
            'key' => $key,
            'management' => ProjectManagement::Team->value,
            'access' => ProjectAccess::Open->value,
            'template' => ProjectTemplate::Kanban->value,
        ])
        ->assertSessionHasErrors('key');
})->with(['A', '1APP', 'TOOLONG', 'AP-P']);

it('lists only the projects the user can see, with their role', function (): void {
    $user = User::factory()->create();
    Project::factory()->create(['access' => ProjectAccess::Private]);
    $limited = Project::factory()->create(['access' => ProjectAccess::Limited]);
    $private = ProjectMember::factory()->for($user)->for(Project::factory()->state(['access' => ProjectAccess::Private]))->create();

    actingAs($user)
        ->get(route('projects.index'))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->has('projects.data', 2)
            ->where('projects.data.0.id', $limited->id)
            ->where('projects.data.0.role', ProjectRole::Viewer->value)
            ->where('projects.data.1.id', $private->project_id)
            ->where('projects.data.1.role', ProjectRole::Member->value)
            ->where('canCreate', false));
});

it('lists the projects in pages of ten', function (): void {
    Project::factory()->count(11)->create();

    actingAs(User::factory()->create())
        ->get(route('projects.index', ['page' => 2]))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->has('projects.data', 1)
            ->where('projects.current_page', 2)
            ->where('projects.last_page', 2)
            ->where('projects.total', 11));
});

it('searches the projects by name, key or description across every page', function (): void {
    Project::factory()->count(15)->create(['description' => null]);
    $byName = Project::factory()->create(['name' => 'Billing Service', 'key' => 'BIL']);
    $byDescription = Project::factory()->create(['name' => 'Payments', 'key' => 'PAY', 'description' => 'Sends billing reminders']);

    actingAs(User::factory()->create())
        ->get(route('projects.index', ['search' => ' billing ']))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->where('search', 'billing')
            ->where('hasProjects', true)
            ->has('projects.data', 2)
            ->where('projects.data.0.id', $byName->id)
            ->where('projects.data.1.id', $byDescription->id)
            ->where('projects.next_page_url', null));
});

it('treats wildcard characters in the search as plain text', function (): void {
    Project::factory()->create(['name' => 'Alpha']);

    actingAs(User::factory()->create())
        ->get(route('projects.index', ['search' => '%']))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->has('projects.data', 0)
            ->where('hasProjects', true));
});

it('keeps people who are not administrators from creating projects', function (): void {
    actingAs(User::factory()->create())
        ->get(route('projects.create'))
        ->assertStatus(Response::HTTP_FORBIDDEN);
});
