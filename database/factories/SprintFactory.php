<?php

declare(strict_types = 1);

namespace Database\Factories;

use App\Enums\SprintStatus;
use App\Models\Project;
use App\Models\Sprint;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Sprint>
 */
class SprintFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $start = fake()->dateTimeBetween('-1 month', '+1 month');

        return [
            'project_id' => Project::factory(),
            'name' => 'Sprint '.fake()->unique()->numberBetween(1, 1000),
            'starts_on' => $start,
            'ends_on' => (clone $start)->modify('+11 days'),
            'goal' => null,
            'status' => SprintStatus::Future,
        ];
    }

    public function active(): static
    {
        return $this->state(['status' => SprintStatus::Active]);
    }

    public function closed(): static
    {
        return $this->state(['status' => SprintStatus::Closed]);
    }
}
