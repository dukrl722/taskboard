<?php

declare(strict_types = 1);

namespace Database\Factories;

use App\Enums\ProjectAccess;
use App\Enums\ProjectManagement;
use App\Enums\ProjectTemplate;
use App\Models\Project;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Project>
 */
class ProjectFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->unique()->words(2, true),
            'key' => fake()->unique()->regexify('[A-Z][A-Z0-9]{2,4}'),
            'description' => fake()->sentence(),
            'color' => fake()->hexColor(),
            'management' => ProjectManagement::Team,
            'access' => ProjectAccess::Open,
            'template' => ProjectTemplate::Kanban,
            'lead_id' => User::factory(),
        ];
    }
}
