<?php

declare(strict_types = 1);

namespace Database\Factories;

use App\Models\Issue;
use App\Models\IssueChange;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<IssueChange>
 */
class IssueChangeFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'issue_id' => Issue::factory(),
            'user_id' => User::factory(),
            'field' => 'title',
            'from' => fake()->sentence(3),
            'to' => fake()->sentence(3),
        ];
    }
}
