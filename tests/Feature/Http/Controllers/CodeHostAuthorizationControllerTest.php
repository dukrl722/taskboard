<?php

declare(strict_types = 1);

use App\Models\ProjectMember;
use Symfony\Component\HttpFoundation\Response;

use function Pest\Laravel\actingAs;

beforeEach(function (): void {
    config(['services.github.client_id' => 'test-client', 'services.github.client_secret' => 'test-secret']);
});

it('sends the manager to the code host to authorize the project', function (): void {
    $member = ProjectMember::factory()->admin()->create();

    actingAs($member->user)
        ->post(route('projects.code-host.authorization.store', $member->project), ['code_host' => 'github'])
        ->assertRedirectContains('https://github.com/login/oauth/authorize')
        ->assertSessionHas('code_host_authorization.project_id', $member->project_id)
        ->assertSessionHas('code_host_authorization.provider', 'github');
});

it('refuses code hosts this server is not set up for', function (): void {
    $member = ProjectMember::factory()->admin()->create();

    actingAs($member->user)
        ->post(route('projects.code-host.authorization.store', $member->project), ['code_host' => 'gitlab'])
        ->assertSessionHasErrors('code_host');
});

it('keeps members who do not manage the project from connecting it', function (): void {
    $member = ProjectMember::factory()->create();

    actingAs($member->user)
        ->post(route('projects.code-host.authorization.store', $member->project), ['code_host' => 'github'])
        ->assertStatus(Response::HTTP_FORBIDDEN);
});
