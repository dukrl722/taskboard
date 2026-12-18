<?php

declare(strict_types = 1);

use App\Models\CodeHostConnection;
use App\Models\ProjectMember;
use App\Models\Repository;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Symfony\Component\HttpFoundation\Response;

use function Pest\Laravel\actingAs;

beforeEach(function (): void {
    Http::preventStrayRequests();
});

it('links a repository from its pasted URL and creates its webhook', function (): void {
    $member = ProjectMember::factory()->admin()->create();
    $connection = CodeHostConnection::factory()->for($member->project)->create();
    Http::fake([
        'api.github.com/repos/acme/app' => Http::response(['id' => 42, 'full_name' => 'acme/app', 'html_url' => 'https://github.com/acme/app']),
        'api.github.com/repos/acme/app/hooks' => Http::response(['id' => 99], Response::HTTP_CREATED),
    ]);

    actingAs($member->user)
        ->post(route('projects.repositories.store', $member->project), ['repository' => 'https://github.com/acme/app.git'])
        ->assertRedirect();

    expect($connection->repositories()->sole()->only('full_name', 'external_id', 'webhook_id'))
        ->toBe(['full_name' => 'acme/app', 'external_id' => '42', 'webhook_id' => '99']);
});

it('refreshes an expired GitLab token before calling the API', function (): void {
    $member = ProjectMember::factory()->admin()->create();
    $connection = CodeHostConnection::factory()->gitLab()->for($member->project)->create(['token_expires_at' => now()->subHour()]);
    Http::fake([
        'gitlab.com/oauth/token' => Http::response(['access_token' => 'fresh', 'refresh_token' => 'next', 'expires_in' => 7200]),
        'gitlab.com/api/v4/projects/acme%2Fbackend%2Fapi' => Http::response(['id' => 7, 'path_with_namespace' => 'acme/backend/api', 'web_url' => 'https://gitlab.com/acme/backend/api']),
        'gitlab.com/api/v4/projects/7/hooks' => Http::response(['id' => 3], Response::HTTP_CREATED),
    ]);

    actingAs($member->user)
        ->post(route('projects.repositories.store', $member->project), ['repository' => 'acme/backend/api'])
        ->assertRedirect();

    expect($connection->fresh()?->access_token)->toBe('fresh')
        ->and($connection->repositories()->sole()->full_name)->toBe('acme/backend/api');
    Http::assertSent(fn(Request $request): bool => str_contains($request->url(), '/hooks') && $request->hasHeader('Authorization', 'Bearer fresh'));
});

it('reports a repository the code host cannot find', function (): void {
    $member = ProjectMember::factory()->admin()->create();
    CodeHostConnection::factory()->for($member->project)->create();
    Http::fake(['api.github.com/repos/acme/missing' => Http::response([], Response::HTTP_NOT_FOUND)]);

    actingAs($member->user)
        ->post(route('projects.repositories.store', $member->project), ['repository' => 'acme/missing'])
        ->assertSessionHasErrors('repository');

    expect(Repository::query()->count())->toBe(0);
});

it('unlinks a repository and deletes its webhook', function (): void {
    $member = ProjectMember::factory()->admin()->create();
    $repository = Repository::factory()->for(CodeHostConnection::factory()->for($member->project), 'connection')->create(['full_name' => 'acme/app', 'webhook_id' => '99']);
    Http::fake(['api.github.com/repos/acme/app/hooks/99' => Http::response(status: Response::HTTP_NO_CONTENT)]);

    actingAs($member->user)
        ->delete(route('projects.repositories.destroy', [$member->project, $repository]))
        ->assertRedirect();

    expect(Repository::query()->count())->toBe(0);
    Http::assertSentCount(1);
});

it('does not unlink repositories of another project', function (): void {
    $member = ProjectMember::factory()->admin()->create();
    $repository = Repository::factory()->create();

    actingAs($member->user)
        ->delete(route('projects.repositories.destroy', [$member->project, $repository]))
        ->assertNotFound();
});
