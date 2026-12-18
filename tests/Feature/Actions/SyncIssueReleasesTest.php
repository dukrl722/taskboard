<?php

declare(strict_types = 1);

use App\Actions\SyncIssueReleases;
use App\Models\Issue;
use App\Models\Release;
use App\Models\User;

it('links the issue to the releases and records the change', function (): void {
    $issue = Issue::factory()->create();
    $old = Release::factory()->for($issue->project)->create(['name' => 'v1.0.0']);
    $new = Release::factory()->for($issue->project)->create(['name' => 'v1.1.0']);
    $issue->releases()->attach($old);

    resolve(SyncIssueReleases::class)->handle($issue, User::factory()->create(), [$new->id]);

    expect($issue->releases()->pluck('id')->all())->toBe([$new->id])
        ->and($issue->history()->sole()->only('field', 'from', 'to'))
        ->toBe(['field' => 'releases', 'from' => 'v1.0.0', 'to' => 'v1.1.0']);
});

it('records nothing when the releases stay the same', function (): void {
    $issue = Issue::factory()->create();
    $release = Release::factory()->for($issue->project)->create();
    $issue->releases()->attach($release);

    resolve(SyncIssueReleases::class)->handle($issue, User::factory()->create(), [$release->id]);

    expect($issue->history()->exists())->toBeFalse();
});
