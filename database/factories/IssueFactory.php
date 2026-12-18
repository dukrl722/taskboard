<?php

declare(strict_types = 1);

namespace Database\Factories;

use App\Enums\IssuePriority;
use App\Enums\IssueType;
use App\Models\Column;
use App\Models\Issue;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Issue>
 */
class IssueFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'column_id' => Column::factory(),
            'project_id' => fn(array $attributes): mixed => Column::query()->whereKey($attributes['column_id'])->value('project_id'),
            'number' => fake()->unique()->numberBetween(1, 100000),
            'title' => fake()->sentence(4),
            'type' => IssueType::Task,
            'priority' => IssuePriority::Medium,
            'points' => null,
            'labels' => [],
            'position' => fake()->numberBetween(1, 1000),
        ];
    }
}
