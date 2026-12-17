<?php

declare(strict_types = 1);

namespace Database\Seeders;

use App\Models\Project;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        $user = User::factory()->create([
            'name' => 'Test User',
            'email' => 'test@example.com',
        ]);

        $leads = User::factory()->createMany([
            ['name' => 'Ana Ribeiro', 'email' => 'ana@example.com'],
            ['name' => 'Bruno Lima', 'email' => 'bruno@example.com'],
            ['name' => 'Carla Souza', 'email' => 'carla@example.com'],
            ['name' => 'Daniel Melo', 'email' => 'daniel@example.com'],
        ]);

        $projects = [
            ['MH Portal', 'MH', '#3566c8', 'Customer portal for orders, billing and support', true],
            ['Mobile App', 'APP', '#0b7fb3', 'iOS and Android app for field teams', true],
            ['Billing Service', 'BIL', '#2f7d46', 'Invoices, payments and tax rules', false],
            ['Marketing Site', 'WEB', '#c23d68', 'Public website and landing pages', false],
        ];

        foreach ($projects as $position => [$name, $key, $color, $description, $starred]) {
            $project = Project::factory()->create([
                'name' => $name,
                'key' => $key,
                'color' => $color,
                'description' => $description,
                'lead_id' => $leads[$position]->id,
            ]);

            if ($starred) {
                $project->starredBy()->attach($user);
            }
        }
    }
}
