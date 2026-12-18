<?php

declare(strict_types = 1);

use App\Actions\CreateProject;
use App\Enums\ColumnCategory;
use App\Enums\ProjectAccess;
use App\Enums\ProjectManagement;
use App\Enums\ProjectRole;
use App\Enums\ProjectTemplate;
use App\Models\User;

it('gives each new project the next color in the rotation', function (): void {
    $attributes = fn(string $key): array => [
        'name' => $key,
        'key' => $key,
        'management' => ProjectManagement::Team,
        'access' => ProjectAccess::Open,
        'template' => ProjectTemplate::Kanban,
        'lead_id' => null,
    ];

    $colors = collect(['AA', 'BB', 'CC', 'DD', 'EE', 'FF', 'GG', 'HH', 'II'])
        ->map(fn(string $key): string => resolve(CreateProject::class)->handle($attributes($key))->color);

    expect($colors->take(8)->unique())->toHaveCount(8)
        ->and($colors->last())->toBe($colors->first());
});

it('sets up a board that ends in a done column', function (): void {
    $project = resolve(CreateProject::class)->handle([
        'name' => 'Board',
        'key' => 'BRD',
        'management' => ProjectManagement::Team,
        'access' => ProjectAccess::Open,
        'template' => ProjectTemplate::Kanban,
        'lead_id' => null,
    ]);

    $categories = $project->columns()->get()->pluck('category');

    expect($categories->first())->toBe(ColumnCategory::ToDo)
        ->and($categories->last())->toBe(ColumnCategory::Done)
        ->and($categories)->toHaveCount(6);
});

it('plans a first sprint for scrum projects', function (): void {
    $project = resolve(CreateProject::class)->handle([
        'name' => 'Sprints',
        'key' => 'SPR',
        'management' => ProjectManagement::Team,
        'access' => ProjectAccess::Open,
        'template' => ProjectTemplate::Scrum,
        'lead_id' => null,
    ]);

    expect($project->sprints()->sole()->name)->toBe('SPR Sprint 1');
});

it('plans no sprint for kanban projects', function (): void {
    $project = resolve(CreateProject::class)->handle([
        'name' => 'Flow',
        'key' => 'FLW',
        'management' => ProjectManagement::Team,
        'access' => ProjectAccess::Open,
        'template' => ProjectTemplate::Kanban,
        'lead_id' => null,
    ]);

    expect($project->sprints()->exists())->toBeFalse();
});

it('makes the lead an admin of the new project', function (): void {
    $lead = User::factory()->create();

    $project = resolve(CreateProject::class)->handle([
        'name' => 'Board',
        'key' => 'BRD',
        'management' => ProjectManagement::Team,
        'access' => ProjectAccess::Private,
        'template' => ProjectTemplate::Kanban,
        'lead_id' => $lead->id,
    ]);

    expect($project->roleFor($lead))->toBe(ProjectRole::Admin);
});
