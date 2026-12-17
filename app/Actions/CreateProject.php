<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Enums\ProjectAccess;
use App\Enums\ProjectManagement;
use App\Enums\ProjectTemplate;
use App\Models\Project;

class CreateProject
{
    private const array COLORS = ['#3566c8', '#0b7fb3', '#2f7d46', '#c23d68', '#b7791f', '#8e3fa6', '#1f7a7a', '#4b4fd6'];

    /**
     * @param  array{name: string, key: string, management: ProjectManagement, access: ProjectAccess, template: ProjectTemplate, lead_id: int|null}  $attributes
     */
    public function handle(array $attributes): Project
    {
        return Project::query()->create([
            ...$attributes,
            'color' => self::COLORS[Project::query()->count() % count(self::COLORS)],
        ]);
    }
}
