<?php

declare(strict_types = 1);

namespace Database\Factories;

use App\Enums\CodeHost;
use App\Models\CodeHostConnection;
use App\Models\Project;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<CodeHostConnection>
 */
class CodeHostConnectionFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'project_id' => Project::factory(),
            'provider' => CodeHost::GitHub,
            'account' => fake()->userName(),
            'access_token' => Str::random(40),
        ];
    }

    public function gitLab(): static
    {
        return $this->state(fn(array $attributes) => [
            'provider' => CodeHost::GitLab,
            'refresh_token' => Str::random(40),
            'token_expires_at' => now()->addHours(2),
        ]);
    }

    public function bitbucket(): static
    {
        return $this->state(fn(array $attributes) => [
            'provider' => CodeHost::Bitbucket,
            'refresh_token' => Str::random(40),
            'token_expires_at' => now()->addHours(2),
        ]);
    }
}
