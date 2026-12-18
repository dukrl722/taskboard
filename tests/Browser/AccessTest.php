<?php

declare(strict_types = 1);

use App\Enums\ProjectAccess;
use App\Enums\ProjectRole;
use App\Models\Project;
use App\Models\ProjectMember;
use App\Models\User;

use function Pest\Laravel\actingAs;

it('adds several people to a project with one role', function (): void {
    $manager = ProjectMember::factory()->admin()->for(Project::factory()->state(['access' => ProjectAccess::Private, 'lead_id' => null]))->create();
    $people = User::factory()->count(2)->create();
    actingAs($manager->user);

    visit(route('projects.access.show', $manager->project))
        ->click('@add-people')
        ->click("@candidate-{$people[0]->id}")
        ->click("@candidate-{$people[1]->id}")
        ->click('@role-add-role-viewer')
        ->click('@add-people-submit')
        ->assertSee('2 people added as viewers')
        ->assertPresent("@member-{$people[1]->id}")
        ->assertNoJavaScriptErrors();

    expect($manager->project->roleFor($people[0]))->toBe(ProjectRole::Viewer);
});

it('shows a viewer the board without ways to change it', function (): void {
    $viewer = ProjectMember::factory()->viewer()->create();
    actingAs($viewer->user);

    visit(route('projects.board.show', $viewer->project))
        ->assertSee('View only')
        ->assertMissing('[data-test="create-issue"]')
        ->assertMissing('[data-test="tab-access"]')
        ->assertNoJavaScriptErrors();
});
