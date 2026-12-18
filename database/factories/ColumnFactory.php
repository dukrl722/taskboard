<?php

declare(strict_types = 1);

namespace Database\Factories;

use App\Enums\ColumnCategory;
use App\Models\Column;
use App\Models\Project;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Column>
 */
class ColumnFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'project_id' => Project::factory(),
            'name' => fake()->words(2, true),
            'wip_limit' => 0,
            'category' => ColumnCategory::InProgress,
            'position' => fake()->numberBetween(1, 100),
        ];
    }

    public function done(): static
    {
        return $this->state(['category' => ColumnCategory::Done]);
    }
}
