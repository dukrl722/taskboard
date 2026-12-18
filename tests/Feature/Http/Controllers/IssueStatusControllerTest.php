<?php

declare(strict_types = 1);

use App\Models\Column;
use App\Models\Issue;
use App\Models\User;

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
