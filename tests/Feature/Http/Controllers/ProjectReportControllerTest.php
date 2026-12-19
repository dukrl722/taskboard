<?php

declare(strict_types = 1);

use App\Enums\ColumnCategory;
use App\Enums\ProjectAccess;
use App\Enums\ProjectTemplate;
use App\Enums\SprintStatus;
use App\Models\Column;
use App\Models\Issue;
use App\Models\Project;
use App\Models\ProjectMember;
use App\Models\Sprint;
use App\Models\User;
use Inertia\Testing\AssertableInertia;
use Symfony\Component\HttpFoundation\Response;

use function Pest\Laravel\actingAs;

it('reports the active sprint day by day from the column history', function (): void {
    $this->travelTo('2026-12-10 15:00:00');
    $project = Project::factory()->create(['template' => ProjectTemplate::Scrum]);
    $sprint = Sprint::factory()->for($project)->create(['status' => SprintStatus::Active, 'starts_on' => '2026-12-08', 'ends_on' => '2026-12-11']);
    $todo = Column::factory()->for($project)->create(['position' => 1, 'category' => ColumnCategory::ToDo]);
    $doing = Column::factory()->for($project)->create(['position' => 2]);
    $done = Column::factory()->for($project)->done()->create(['position' => 3]);
    $ana = User::factory()->create(['name' => 'Ana']);
    $finished = Issue::factory()->for($done)->for($sprint)->for($ana, 'assignee')->create(['points' => 5, 'created_at' => '2026-12-07 09:00:00']);
    $finished->transitions()->createMany([
        ['from_column_id' => $todo->id, 'column_id' => $doing->id, 'created_at' => '2026-12-08 10:00:00'],
        ['from_column_id' => $doing->id, 'column_id' => $done->id, 'created_at' => '2026-12-09 11:00:00'],
    ]);
    Issue::factory()->for($doing)->for($sprint)->for($ana, 'assignee')->create(['points' => 3, 'created_at' => '2026-12-08 09:00:00']);
    $late = Issue::factory()->for($todo)->for($sprint)->create(['points' => 2, 'created_at' => '2026-12-10 09:00:00']);
    $late->transitions()->create(['column_id' => $todo->id, 'created_at' => '2026-12-10 09:00:00']);
    Issue::factory()->for($todo)->for(Sprint::factory()->for($project))->create(['points' => 8]);

    actingAs(User::factory()->create())
        ->get(route('projects.reports.show', $project))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->component('projects/reports')
            ->where('report.sprint', ['name' => $sprint->name, 'starts_on' => '2026-12-08', 'ends_on' => '2026-12-11'])
            ->where('report.days', ['2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11'])
            ->where('report.columns.0.id', $todo->id)
            ->where('report.burndown', ['total' => 10, 'remaining' => [8, 3, 5]])
            ->where('report.flow', [[0, 2, 0], [0, 1, 1], [1, 1, 1]])
            ->where('report.workload', [
                ['name' => 'Ana', 'points' => [0, 3, 5], 'items' => [0, 1, 1]],
                ['name' => null, 'points' => [2, 0, 0], 'items' => [1, 0, 0]],
            ]));
});

it('reports the last two weeks of a kanban board without a burndown', function (): void {
    $this->travelTo('2026-12-19 12:00:00');
    $project = Project::factory()->create(['template' => ProjectTemplate::Kanban]);
    $column = Column::factory()->for($project)->create();
    Issue::factory()->for($column)->create(['created_at' => '2026-12-18 08:00:00']);

    actingAs(User::factory()->create())
        ->get(route('projects.reports.show', $project))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->where('report.sprint', null)
            ->where('report.burndown', null)
            ->has('report.days', 14)
            ->where('report.days.0', '2026-12-06')
            ->where('report.flow.11', [0])
            ->where('report.flow.12', [1]));
});

it('has no report for a scrum project without an active sprint', function (): void {
    $project = Project::factory()->create(['template' => ProjectTemplate::Scrum]);
    Sprint::factory()->for($project)->create();

    actingAs(User::factory()->create())
        ->get(route('projects.reports.show', $project))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page->where('report', null));
});

it('shows the reports to viewers and hides them from people outside a private project', function (): void {
    $viewer = ProjectMember::factory()->viewer()->create();
    $viewer->project->update(['access' => ProjectAccess::Private]);

    actingAs($viewer->user)->get(route('projects.reports.show', $viewer->project))->assertOk();
    actingAs(User::factory()->create())->get(route('projects.reports.show', $viewer->project))->assertStatus(Response::HTTP_FORBIDDEN);
});
