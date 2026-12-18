<?php

declare(strict_types = 1);

use App\Enums\ColumnCategory;
use App\Enums\ReleaseStatus;
use App\Models\Column;
use App\Models\Issue;
use App\Models\Release;

it('is planned until one of its issues leaves the to do columns', function (): void {
    $release = Release::factory()->create();
    $todo = Column::factory()->for($release->project)->create(['category' => ColumnCategory::ToDo]);
    $doing = Column::factory()->for($release->project)->create(['category' => ColumnCategory::InProgress]);
    $issue = Issue::factory()->for($todo)->create();
    $release->issues()->attach($issue);

    expect($release->refresh()->status())->toBe(ReleaseStatus::Planned);

    $issue->update(['column_id' => $doing->id]);

    expect($release->refresh()->status())->toBe(ReleaseStatus::InProgress);
});

it('is released once it has a release date', function (): void {
    expect(Release::factory()->released()->create()->status())->toBe(ReleaseStatus::Released);
});
