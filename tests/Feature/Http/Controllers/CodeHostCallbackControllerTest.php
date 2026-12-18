<?php

declare(strict_types = 1);

use App\Enums\CodeHost;
use App\Models\CodeHostConnection;
use App\Models\ProjectMember;
use App\Models\Repository;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Symfony\Component\HttpFoundation\Response;

use function Pest\Laravel\actingAs;
use function Pest\Laravel\freezeTime;

beforeEach(function (): void {
    config([
        'services.github.client_id' => 'test-client',
        'services.github.client_secret' => 'test-secret',
        'services.gitlab.client_id' => 'test-client',
        'services.gitlab.client_secret' => 'test-secret',
    ]);
    Http::preventStrayRequests();
});

/**
 * @return array{code_host_authorization: array{state: string, project_id: int, provider: string, repository: string|null}}
 */
function pendingAuthorization(ProjectMember $member, CodeHost $codeHost, ?string $repository = null): array
{
    return ['code_host_authorization' => [
        'state' => 'expected-state',
        'project_id' => $member->project_id,
        'provider' => $codeHost->value,
        'repository' => $repository,
    ]];
}

it('connects GitHub and links the repository chosen when the project was created', function (): void {
    freezeTime();
    $member = ProjectMember::factory()->admin()->create();
    Http::fake([
        'github.com/login/oauth/access_token' => Http::response(['access_token' => 'gho_test']),
        'api.github.com/user' => Http::response(['login' => 'ana']),
        'api.github.com/repos/acme/app' => Http::response(['id' => 42, 'full_name' => 'acme/app', 'html_url' => 'https://github.com/acme/app']),
        'api.github.com/repos/acme/app/hooks' => Http::response(['id' => 99], Response::HTTP_CREATED),
    ]);

    actingAs($member->user)
        ->withSession(pendingAuthorization($member, CodeHost::GitHub, 'acme/app'))
        ->get(route('code-hosts.callback', ['codeHost' => 'github', 'code' => 'test-code', 'state' => 'expected-state']))
        ->assertRedirect(route('projects.integration.show', $member->project));

    $connection = CodeHostConnection::query()->sole();
    $repository = Repository::query()->sole();

    expect($connection->project_id)->toBe($member->project_id)
        ->and($connection->account)->toBe('ana')
        ->and($connection->access_token)->toBe('gho_test')
        ->and($repository->full_name)->toBe('acme/app')
        ->and($repository->webhook_id)->toBe('99');
    Http::assertSent(fn(Request $request): bool => str_ends_with($request->url(), '/hooks')
        && $request['config']['url'] === route('repositories.events.store', $repository)
        && $request['config']['secret'] === $repository->webhook_secret);
});

it('stores when a GitLab token expires so it can be refreshed', function (): void {
    freezeTime();
    $member = ProjectMember::factory()->admin()->create();
    Http::fake([
        'gitlab.com/oauth/token' => Http::response(['access_token' => 'glpat', 'refresh_token' => 'glrt', 'expires_in' => 7200]),
        'gitlab.com/api/v4/user' => Http::response(['username' => 'bruno']),
    ]);

    actingAs($member->user)
        ->withSession(pendingAuthorization($member, CodeHost::GitLab))
        ->get(route('code-hosts.callback', ['codeHost' => 'gitlab', 'code' => 'test-code', 'state' => 'expected-state']))
        ->assertRedirect();

    $connection = CodeHostConnection::query()->sole();

    expect($connection->provider)->toBe(CodeHost::GitLab)
        ->and($connection->refresh_token)->toBe('glrt')
        ->and($connection->token_expires_at?->toDateTimeString())->toBe(now()->addHours(2)->toDateTimeString());
});

it('rejects a callback whose state does not match', function (): void {
    $member = ProjectMember::factory()->admin()->create();

    actingAs($member->user)
        ->withSession(pendingAuthorization($member, CodeHost::GitHub))
        ->get(route('code-hosts.callback', ['codeHost' => 'github', 'code' => 'test-code', 'state' => 'forged']))
        ->assertStatus(Response::HTTP_FORBIDDEN);

    expect(CodeHostConnection::query()->count())->toBe(0);
});

it('connects nothing when the person cancels on the code host', function (): void {
    $member = ProjectMember::factory()->admin()->create();

    actingAs($member->user)
        ->withSession(pendingAuthorization($member, CodeHost::GitHub))
        ->get(route('code-hosts.callback', ['codeHost' => 'github', 'error' => 'access_denied', 'state' => 'expected-state']))
        ->assertRedirect(route('projects.integration.show', $member->project));

    expect(CodeHostConnection::query()->count())->toBe(0);
});
