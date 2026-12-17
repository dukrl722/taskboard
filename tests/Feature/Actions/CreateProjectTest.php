<?php

declare(strict_types = 1);

use App\Actions\CreateProject;
use App\Enums\ProjectAccess;
use App\Enums\ProjectManagement;
use App\Enums\ProjectTemplate;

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
