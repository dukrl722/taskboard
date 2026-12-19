<?php

declare(strict_types = 1);

use App\Enums\ColumnCategory;
use App\Enums\ProjectTemplate;
use App\Models\Column;
use App\Models\Issue;
use App\Models\Project;
use App\Models\Sprint;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('opens the reports of the active sprint and switches the workload to items', function (): void {
    $project = Project::factory()->create(['template' => ProjectTemplate::Scrum]);
    $sprint = Sprint::factory()->for($project)->active()->create([
        'name' => 'Sprint 9',
        'starts_on' => now()->subDays(3)->toDateString(),
        'ends_on' => now()->addDays(4)->toDateString(),
    ]);
    $todo = Column::factory()->for($project)->create(['name' => 'Waiting', 'position' => 1, 'category' => ColumnCategory::ToDo]);
    $done = Column::factory()->for($project)->done()->create(['name' => 'Shipped', 'position' => 2]);
    $ana = User::factory()->create(['name' => 'Ana Ribeiro']);
    Issue::factory()->for($todo)->for($sprint)->for($ana, 'assignee')->create(['points' => 5, 'created_at' => now()->subDays(3)]);
    Issue::factory()->for($done)->for($sprint)->create(['points' => 3, 'created_at' => now()->subDays(3)]);
    actingAs(User::factory()->create());

    visit(route('projects.board.show', $project))
        ->click('@tab-reports')
        ->assertPathIs("/projects/{$project->id}/reports")
        ->assertSee('Sprint 9')
        ->assertSee('4 days left')
        ->assertVisible('[data-test=burndown-chart] svg')
        ->assertSee('5 pts left')
        ->assertVisible('[data-test=flow-chart] svg')
        ->assertSee('Shipped')
        ->assertSee('Ana Ribeiro')
        ->hover('[data-test=burndown-chart] rect[fill=transparent]')
        ->assertVisible('[role=tooltip]')
        ->click('@workload-items')
        ->assertAttribute('@workload-items', 'aria-pressed', 'true')
        ->assertSee('Items per person in the sprint, by status.')
        ->assertNoJavaScriptErrors();
});
