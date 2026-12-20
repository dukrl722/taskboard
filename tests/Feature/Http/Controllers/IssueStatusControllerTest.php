<?php

declare(strict_types = 1);

use App\Enums\IssueActivityType;
use App\Models\Column;
use App\Models\Issue;
use App\Models\User;
use App\Notifications\IssueActivity;
use Illuminate\Support\Facades\Notification;

use function Pest\Laravel\actingAs;

it('moves the selected issues to another column', function (): void {
    $column = Column::factory()->create();
    $target = Column::factory()->for($column->project)->done()->create();
    $issues = Issue::factory()->for($column)->count(2)->create();

    actingAs(User::factory()->create())
        ->put(route('projects.issue-status.update', $column->project), [
            'issues' => $issues->modelKeys(),
            'column_id' => $target->id,
        ])
        ->assertSessionHasNoErrors();

    expect($target->issues()->count())->toBe(2);
});

it('tells the assignee when the selected issues change status', function (): void {
    Notification::fake();
    $assignee = User::factory()->create();
    $issue = Issue::factory()->create(['assignee_id' => $assignee->id]);
    $target = Column::factory()->for($issue->project)->done()->create();

    actingAs(User::factory()->create())
        ->put(route('projects.issue-status.update', $issue->project), [
            'issues' => [$issue->id],
            'column_id' => $target->id,
        ]);

    Notification::assertSentTo($assignee, IssueActivity::class, fn(IssueActivity $notification): bool => $notification->type === IssueActivityType::StatusChanged);
});
