<?php

declare(strict_types = 1);

use App\Models\CodeHostConnection;
use App\Models\ProjectMember;
use App\Models\PullRequest;
use App\Models\Repository;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia;
use Symfony\Component\HttpFoundation\Response;

use function Pest\Laravel\actingAs;

it('shows the connection, its repositories and the ones still available to link', function (): void {
    config(['services.github.client_id' => 'test-client', 'services.github.client_secret' => 'test-secret']);
    $member = ProjectMember::factory()->admin()->create();
    $connection = CodeHostConnection::factory()->for($member->project)->create(['account' => 'ana']);
    $repository = Repository::factory()->for($connection, 'connection')->create(['full_name' => 'acme/app']);
    PullRequest::factory()->for($repository)->create(['number' => 7]);
    Http::fake(['api.github.com/user/repos*' => Http::response([
        ['id' => 1, 'full_name' => 'acme/app', 'html_url' => 'https://github.com/acme/app'],
        ['id' => 2, 'full_name' => 'acme/web', 'html_url' => 'https://github.com/acme/web'],
    ])]);

    actingAs($member->user)
        ->get(route('projects.integration.show', $member->project))
        ->assertOk()
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->component('projects/integration')
            ->where('connection.account', 'ana')
            ->where('codeHosts.0.configured', true)
            ->has('repositories', 1)
            ->where('updates.0.number', 7)
            ->missing('available')
            ->loadDeferredProps(fn(AssertableInertia $reload): AssertableInertia => $reload->where('available', ['acme/web'])));
});

it('keeps members who do not manage the project out', function (): void {
    $member = ProjectMember::factory()->create();

    actingAs($member->user)
        ->get(route('projects.integration.show', $member->project))
        ->assertStatus(Response::HTTP_FORBIDDEN);
});
