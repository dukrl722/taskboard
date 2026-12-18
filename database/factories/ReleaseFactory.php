<?php

declare(strict_types = 1);

namespace Database\Factories;

use App\Models\Project;
use App\Models\Release;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Release>
 */
class ReleaseFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'project_id' => Project::factory(),
            'name' => 'v1.'.fake()->unique()->numberBetween(0, 999).'.0',
            'description' => fake()->sentence(3),
            'due_on' => fake()->dateTimeBetween('now', '+2 months'),
            'released_on' => null,
        ];
    }

    public function released(): static
    {
        return $this->state(['released_on' => now()->subDay()]);
    }
}
