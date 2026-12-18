<?php

declare(strict_types = 1);

use App\Enums\ProjectAccess;
use App\Models\Project;
use App\Models\ProjectMember;
use App\Models\User;

it('gives administrators full access to private projects', function (): void {
    $project = Project::factory()->create(['access' => ProjectAccess::Private]);
    $admin = User::factory()->admin()->create();

    expect($admin->can('manage', $project))->toBeTrue();
});

it('hides a private project from people who were not added to it', function (): void {
    $project = Project::factory()->create(['access' => ProjectAccess::Private]);

    expect(User::factory()->create()->can('view', $project))->toBeFalse();
});

it('lets everyone work in an open project without managing it', function (): void {
    $project = Project::factory()->create(['access' => ProjectAccess::Open]);
    $user = User::factory()->create();

    expect($user->can('contribute', $project))->toBeTrue()
        ->and($user->can('manage', $project))->toBeFalse();
});

it('lets everyone see a limited project without changing it', function (): void {
    $project = Project::factory()->create(['access' => ProjectAccess::Limited]);
    $user = User::factory()->create();

    expect($user->can('view', $project))->toBeTrue()
        ->and($user->can('contribute', $project))->toBeFalse();
});

it('uses the role a person was given over the general access', function (): void {
    $member = ProjectMember::factory()->viewer()->for(Project::factory()->state(['access' => ProjectAccess::Open]))->create();

    expect($member->user->can('view', $member->project))->toBeTrue()
        ->and($member->user->can('contribute', $member->project))->toBeFalse();
});

it('lets a project admin manage the project', function (): void {
    $member = ProjectMember::factory()->admin()->for(Project::factory()->state(['access' => ProjectAccess::Private]))->create();

    expect($member->user->can('manage', $member->project))->toBeTrue();
});

it('lets only administrators create projects', function (): void {
    expect(User::factory()->admin()->create()->can('create', Project::class))->toBeTrue()
        ->and(User::factory()->create()->can('create', Project::class))->toBeFalse();
});
