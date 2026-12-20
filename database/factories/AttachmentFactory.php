<?php

declare(strict_types = 1);

namespace Database\Factories;

use App\Models\Attachment;
use App\Models\Issue;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Attachment>
 */
class AttachmentFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = fake()->slug(3).'.pdf';

        return [
            'issue_id' => Issue::factory(),
            'user_id' => User::factory(),
            'name' => $name,
            'path' => 'attachments/'.fake()->uuid().'.pdf',
            'mime_type' => 'application/pdf',
            'size' => fake()->numberBetween(2_000, 2_000_000),
        ];
    }

    public function image(): static
    {
        return $this->state(fn(): array => [
            'name' => fake()->slug(2).'.png',
            'path' => 'attachments/'.fake()->uuid().'.png',
            'mime_type' => 'image/png',
        ]);
    }
}
