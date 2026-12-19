<?php

declare(strict_types = 1);

namespace Database\Factories;

use App\Models\Issue;
use App\Models\IssueTransition;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<IssueTransition>
 */
class IssueTransitionFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'issue_id' => Issue::factory(),
            'column_id' => fn(array $attributes): int => Issue::query()->whereKey($attributes['issue_id'])->firstOrFail()->column_id,
        ];
    }
}
