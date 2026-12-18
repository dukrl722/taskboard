<?php

declare(strict_types = 1);

namespace Database\Factories;

use App\Enums\ProjectRole;
use App\Models\Project;
use App\Models\ProjectMember;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ProjectMember>
 */
class ProjectMemberFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'project_id' => Project::factory(),
            'user_id' => User::factory(),
            'role' => ProjectRole::Member,
        ];
    }

    public function viewer(): static
    {
        return $this->state(fn(array $attributes) => ['role' => ProjectRole::Viewer]);
    }

    public function admin(): static
    {
        return $this->state(fn(array $attributes) => ['role' => ProjectRole::Admin]);
    }
}
