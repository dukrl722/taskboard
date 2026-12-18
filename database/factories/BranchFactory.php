<?php

declare(strict_types = 1);

namespace Database\Factories;

use App\Models\Branch;
use App\Models\Repository;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Branch>
 */
class BranchFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'repository_id' => Repository::factory(),
            'name' => 'feature/'.fake()->unique()->slug(3),
            'commits_count' => fake()->numberBetween(1, 12),
            'last_commit_at' => now()->subHours(fake()->numberBetween(1, 48)),
        ];
    }
}
