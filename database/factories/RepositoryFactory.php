<?php

declare(strict_types = 1);

namespace Database\Factories;

use App\Models\CodeHostConnection;
use App\Models\Repository;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Repository>
 */
class RepositoryFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $fullName = fake()->unique()->userName().'/'.fake()->slug(2);

        return [
            'code_host_connection_id' => CodeHostConnection::factory(),
            'external_id' => (string) fake()->unique()->randomNumber(8),
            'full_name' => $fullName,
            'url' => "https://github.com/{$fullName}",
            'webhook_id' => (string) fake()->randomNumber(8),
            'webhook_secret' => Str::random(40),
        ];
    }
}
