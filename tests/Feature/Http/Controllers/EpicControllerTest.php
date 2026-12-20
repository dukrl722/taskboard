<?php

declare(strict_types = 1);

use App\Enums\EpicColor;
use App\Models\Epic;
use App\Models\Issue;
use App\Models\Project;
use App\Models\ProjectMember;
use App\Models\User;
use Symfony\Component\HttpFoundation\Response;

use function Pest\Laravel\actingAs;

it('creates an epic with a unique name within the project', function (): void {
    $project = Project::factory()->create();
    $user = User::factory()->create();

    actingAs($user)
        ->post(route('projects.epics.store', $project), [
            'name' => ' Client portal ',
            'color' => EpicColor::Amber->value,
            'description' => 'Orders and invoices for clients',
            'due_on' => '2027-02-01',
        ])
        ->assertSessionHasNoErrors();

    actingAs($user)
        ->post(route('projects.epics.store', $project), ['name' => 'Client portal', 'color' => EpicColor::Blue->value])
        ->assertSessionHasErrors('name');

    expect($project->epics()->sole())
        ->name->toBe('Client portal')
        ->color->toBe(EpicColor::Amber)
        ->due_on->toDateString()->toBe('2027-02-01');
});

it('allows the same epic name in another project', function (): void {
    $epic = Epic::factory()->create();

    actingAs(User::factory()->create())
        ->post(route('projects.epics.store', Project::factory()->create()), ['name' => $epic->name, 'color' => EpicColor::Blue->value])
        ->assertSessionHasNoErrors();

    expect(Epic::query()->count())->toBe(2);
});

it('requires a name and a known color', function (): void {
    actingAs(User::factory()->create())
        ->post(route('projects.epics.store', Project::factory()->create()), ['name' => ' ', 'color' => 'rainbow'])
        ->assertSessionHasErrors(['name', 'color']);
});

it('updates the fields of an epic', function (): void {
    $epic = Epic::factory()->create(['description' => 'Old']);

    actingAs(User::factory()->create())
        ->patch(route('projects.epics.update', [$epic->project, $epic]), ['name' => 'Platform', 'color' => EpicColor::Pink->value, 'description' => ''])
        ->assertSessionHasNoErrors();

    expect($epic->refresh())
        ->name->toBe('Platform')
        ->color->toBe(EpicColor::Pink)
        ->description->toBeNull();
});

it('refuses to rename an epic to a name already in use', function (): void {
    $epic = Epic::factory()->create();
    $other = Epic::factory()->for($epic->project)->create();

    actingAs(User::factory()->create())
        ->patch(route('projects.epics.update', [$epic->project, $epic]), ['name' => $other->name])
        ->assertSessionHasErrors('name');
});

it('does not update an epic through another project', function (): void {
    $epic = Epic::factory()->create();

    actingAs(User::factory()->create())
        ->patch(route('projects.epics.update', [Project::factory()->create(), $epic]), ['name' => 'Hijacked'])
        ->assertNotFound();
});

it('deletes an epic and keeps its items without an epic', function (): void {
    $issue = Issue::factory()->create();
    $epic = Epic::factory()->for($issue->project)->create();
    $issue->update(['epic_id' => $epic->id]);

    actingAs(User::factory()->admin()->create())
        ->delete(route('projects.epics.destroy', [$epic->project, $epic]))
        ->assertSessionHasNoErrors();

    expect(Epic::query()->exists())->toBeFalse()
        ->and($issue->refresh()->epic_id)->toBeNull();
});

it('only lets project managers delete epics', function (): void {
    $epic = Epic::factory()->create();

    actingAs(User::factory()->create())
        ->delete(route('projects.epics.destroy', [$epic->project, $epic]))
        ->assertStatus(Response::HTTP_FORBIDDEN);
});

it('does not let a viewer create epics', function (): void {
    $project = Project::factory()->create();
    $viewer = ProjectMember::factory()->viewer()->for($project)->create();

    actingAs($viewer->user)
        ->post(route('projects.epics.store', $project), ['name' => 'Blocked', 'color' => EpicColor::Blue->value])
        ->assertStatus(Response::HTTP_FORBIDDEN);
});
