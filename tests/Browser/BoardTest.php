<?php

declare(strict_types = 1);

use App\Models\Column;
use App\Models\Issue;
use App\Models\Project;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('adds an item from the quick add box', function (): void {
    actingAs(User::factory()->create());
    $column = Column::factory()->for(Project::factory()->create(['key' => 'OPS']))->create();

    visit(route('projects.board.show', $column->project))
        ->click("@add-item-all-{$column->id}")
        ->type('@quick-add-title', 'Order details page')
        ->keys('@quick-add-title', 'Enter')
        ->assertPresent("[data-test=cell-all-{$column->id}] [data-test=issue-OPS-1]")
        ->assertSee('Order details page')
        ->assertNoJavaScriptErrors();

    expect(Issue::query()->sole()->title)->toBe('Order details page');
});

it('drags an item into another column', function (): void {
    actingAs(User::factory()->create());
    $project = Project::factory()->create(['key' => 'OPS']);
    $from = Column::factory()->for($project)->create(['position' => 1]);
    $to = Column::factory()->for($project)->create(['position' => 2]);
    $issue = Issue::factory()->for($from)->create(['number' => 1]);

    visit(route('projects.board.show', $project))
        ->drag('@issue-OPS-1', "@cell-all-{$to->id}")
        ->assertPresent("[data-test=cell-all-{$to->id}] [data-test=issue-OPS-1]")
        ->refresh()
        ->assertPresent("[data-test=cell-all-{$to->id}] [data-test=issue-OPS-1]");

    expect($issue->refresh()->column_id)->toBe($to->id);
});
