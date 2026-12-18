<?php

declare(strict_types = 1);

use App\Actions\CreateColumn;
use App\Enums\ColumnCategory;
use App\Models\Column;
use App\Models\Project;

it('places a new column before the first done column', function (): void {
    $project = Project::factory()->create();
    $todo = Column::factory()->for($project)->create(['position' => 1, 'category' => ColumnCategory::ToDo]);
    $done = Column::factory()->for($project)->done()->create(['position' => 2]);

    $column = resolve(CreateColumn::class)->handle($project, [
        'name' => 'Review',
        'wip_limit' => 2,
        'category' => ColumnCategory::InProgress,
    ]);

    expect($project->columns()->pluck('id')->all())->toBe([$todo->id, $column->id, $done->id]);
});
