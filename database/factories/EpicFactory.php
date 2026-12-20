<?php

declare(strict_types = 1);

namespace Database\Factories;

use App\Enums\EpicColor;
use App\Models\Epic;
use App\Models\Project;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Epic>
 */
class EpicFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'project_id' => Project::factory(),
            'name' => fake()->unique()->words(2, true),
            'color' => fake()->randomElement(EpicColor::cases()),
            'description' => null,
            'due_on' => null,
        ];
    }
}
