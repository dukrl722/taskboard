<?php

declare(strict_types = 1);

namespace Database\Factories;

use App\Models\Issue;
use App\Models\Subtask;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Subtask>
 */
class SubtaskFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'issue_id' => Issue::factory(),
            'title' => fake()->sentence(3),
            'done' => false,
            'position' => fake()->numberBetween(1, 100),
        ];
    }
}
