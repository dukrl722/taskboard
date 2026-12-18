<?php

declare(strict_types = 1);

namespace Database\Factories;

use App\Enums\PullRequestState;
use App\Models\PullRequest;
use App\Models\Repository;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PullRequest>
 */
class PullRequestFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $number = fake()->unique()->numberBetween(1, 9999);

        return [
            'repository_id' => Repository::factory(),
            'number' => $number,
            'title' => fake()->sentence(5),
            'source_branch' => 'feature/'.fake()->slug(3),
            'target_branch' => 'main',
            'state' => PullRequestState::Open,
            'author' => fake()->userName(),
            'url' => "https://github.com/acme/app/pull/{$number}",
        ];
    }

    public function merged(): static
    {
        return $this->state(fn(array $attributes) => ['state' => PullRequestState::Merged]);
    }
}
