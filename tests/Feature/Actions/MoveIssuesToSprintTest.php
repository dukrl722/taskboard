<?php

declare(strict_types = 1);

use App\Actions\MoveIssuesToSprint;
use App\Models\Column;
use App\Models\Issue;
use App\Models\Sprint;

it('moves issues into a sprint right before the given issue', function (): void {
    $sprint = Sprint::factory()->create();
    $column = Column::factory()->for($sprint->project)->create();
    $first = Issue::factory()->for($column)->for($sprint)->create(['rank' => 1]);
    $second = Issue::factory()->for($column)->for($sprint)->create(['rank' => 2]);
    $movingA = Issue::factory()->for($column)->create(['rank' => 3]);
    $movingB = Issue::factory()->for($column)->create(['rank' => 4]);

    resolve(MoveIssuesToSprint::class)->handle($sprint->project, [$movingB->id, $movingA->id], $sprint, $second);

    expect($sprint->issues()->orderBy('rank')->pluck('id')->all())
        ->toBe([$first->id, $movingA->id, $movingB->id, $second->id]);
});

it('moves issues back to the backlog', function (): void {
    $sprint = Sprint::factory()->create();
    $issue = Issue::factory()->for(Column::factory()->for($sprint->project))->for($sprint)->create();

    resolve(MoveIssuesToSprint::class)->handle($sprint->project, [$issue->id], null, null);

    expect($issue->refresh()->sprint_id)->toBeNull();
});
