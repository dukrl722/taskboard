<?php

declare(strict_types = 1);

use App\Actions\MoveIssue;
use App\Models\Column;
use App\Models\Issue;

it('moves an issue into another column right before the given issue', function (): void {
    $from = Column::factory()->create();
    $to = Column::factory()->for($from->project)->create();
    $moving = Issue::factory()->for($from)->create();
    $first = Issue::factory()->for($to)->create(['position' => 1]);
    $second = Issue::factory()->for($to)->create(['position' => 2]);

    resolve(MoveIssue::class)->handle($moving, $to, $second);

    expect($to->issues()->orderBy('position')->pluck('id')->all())->toBe([$first->id, $moving->id, $second->id]);
});

it('moves an issue to the bottom of the column when no issue follows it', function (): void {
    $column = Column::factory()->create();
    $moving = Issue::factory()->for($column)->create(['position' => 1]);
    $other = Issue::factory()->for($column)->create(['position' => 2]);

    resolve(MoveIssue::class)->handle($moving, $column, null);

    expect($column->issues()->orderBy('position')->pluck('id')->all())->toBe([$other->id, $moving->id]);
});
