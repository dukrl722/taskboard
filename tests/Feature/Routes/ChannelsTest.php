<?php

declare(strict_types = 1);

use App\Enums\ProjectAccess;
use App\Models\Project;
use App\Models\User;

use function Pest\Laravel\actingAs;

beforeEach(function (): void {
    config([
        'broadcasting.default' => 'reverb',
        'broadcasting.connections.reverb.key' => 'key',
        'broadcasting.connections.reverb.secret' => 'secret',
        'broadcasting.connections.reverb.app_id' => 'app',
    ]);

    require base_path('routes/channels.php');
});

it('lets people who can see a project listen to its board', function (): void {
    $project = Project::factory()->create(['access' => ProjectAccess::Open]);

    actingAs(User::factory()->create())
        ->post('/broadcasting/auth', ['socket_id' => '1234.5678', 'channel_name' => "private-projects.{$project->id}"])
        ->assertOk();
});

it('keeps people out of the board of a private project', function (): void {
    $project = Project::factory()->create(['access' => ProjectAccess::Private]);

    actingAs(User::factory()->create())
        ->post('/broadcasting/auth', ['socket_id' => '1234.5678', 'channel_name' => "private-projects.{$project->id}"])
        ->assertForbidden();
});

it('lets people listen only to their own notifications', function (): void {
    $user = User::factory()->create();

    actingAs($user)
        ->post('/broadcasting/auth', ['socket_id' => '1234.5678', 'channel_name' => "private-App.Models.User.{$user->id}"])
        ->assertOk();

    actingAs($user)
        ->post('/broadcasting/auth', ['socket_id' => '1234.5678', 'channel_name' => 'private-App.Models.User.'.User::factory()->create()->id])
        ->assertForbidden();
});
