<?php

declare(strict_types = 1);

use App\Models\ProjectMember;
use App\Models\User;

it('stops a project admin from changing their own role', function (): void {
    $member = ProjectMember::factory()->admin()->create();

    expect($member->user->can('update', $member))->toBeFalse()
        ->and($member->user->can('delete', $member))->toBeFalse();
});

it('lets a project admin change the role of someone else', function (): void {
    $admin = ProjectMember::factory()->admin()->create();
    $other = ProjectMember::factory()->for($admin->project)->create();

    expect($admin->user->can('update', $other))->toBeTrue();
});

it('lets an administrator change any role', function (): void {
    $member = ProjectMember::factory()->create();

    expect(User::factory()->admin()->create()->can('delete', $member))->toBeTrue();
});
