<?php

declare(strict_types = 1);

use App\Enums\IssuePriority;
use App\Enums\ProjectTemplate;
use App\Models\Column;
use App\Models\Issue;
use App\Models\Project;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('edits an issue from its detail dialog and shows the change in the activity', function (): void {
    actingAs(User::factory()->create(['name' => 'Ana Ribeiro']));
    $project = Project::factory()->create(['key' => 'OPS', 'template' => ProjectTemplate::Kanban]);
    $issue = Issue::factory()->for(Column::factory()->for($project))->create([
        'number' => 1,
        'title' => 'Fix login',
        'priority' => IssuePriority::Medium,
    ]);

    visit(route('projects.board.show', $project))
        ->click('@open-OPS-1')
        ->assertValue('@issue-title', 'Fix login')
        ->select('@issue-priority', '3')
        ->assertSee('changed Priority')
        ->type('@issue-comment', 'Checked on staging')
        ->click('@issue-comment-save')
        ->assertSee('Checked on staging')
        ->type('@issue-add-subtask', 'Write a test')
        ->keys('@issue-add-subtask', 'Enter')
        ->assertSee('0/1 done')
        ->assertNoJavaScriptErrors();

    expect($issue->refresh()->priority)->toBe(IssuePriority::High)
        ->and($issue->comments()->count())->toBe(1)
        ->and($issue->subtasks()->count())->toBe(1);
});

it('creates an issue from the toolbar with the details filled in the dialog', function (): void {
    actingAs(User::factory()->create());
    $project = Project::factory()->create(['key' => 'OPS', 'template' => ProjectTemplate::Kanban]);
    Column::factory()->for($project)->create();

    visit(route('projects.board.show', $project))
        ->click('Create')
        ->type('@issue-title', 'Export clients')
        ->type('@issue-points', '5')
        ->click('@issue-create')
        ->assertPresent('[data-test=issue-OPS-1]')
        ->assertMissing('[data-test=issue-dialog]');

    expect($project->issues()->sole())
        ->title->toBe('Export clients')
        ->points->toBe(5);
});
