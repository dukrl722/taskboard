<?php

declare(strict_types = 1);

use App\Actions\FindIssueByKey;
use App\Models\Column;
use App\Models\Issue;
use App\Models\Project;

it('finds an issue of the project by its key', function (): void {
    $project = Project::factory()->create(['key' => 'MH']);
    $issue = Issue::factory()->for(Column::factory()->for($project))->create(['number' => 104]);

    expect(resolve(FindIssueByKey::class)->handle($project, 'MH-104')?->id)->toBe($issue->id);
});

it('ignores keys of other projects and malformed keys', function (string $key): void {
    $project = Project::factory()->create(['key' => 'MH']);
    Issue::factory()->for(Column::factory()->for($project))->create(['number' => 104]);

    expect(resolve(FindIssueByKey::class)->handle($project, $key))->toBeNull();
})->with(['APP-104', 'MH-10x', 'MH-', '104']);
