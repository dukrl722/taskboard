<?php

declare(strict_types = 1);

namespace App\CodeHosts;

use App\Enums\CheckStatus;
use App\Enums\CodeHost;
use App\Enums\PullRequestState;
use App\Enums\ReviewStatus;
use App\Models\CodeHostConnection;
use App\Models\Repository;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class BitbucketDriver extends CodeHostDriver
{
    private const array EVENTS = [
        'repo:push',
        'repo:commit_status_created',
        'repo:commit_status_updated',
        'pullrequest:created',
        'pullrequest:updated',
        'pullrequest:fulfilled',
        'pullrequest:rejected',
        'pullrequest:approved',
        'pullrequest:unapproved',
        'pullrequest:changes_request_created',
        'pullrequest:changes_request_removed',
    ];

    public function authorizationUrl(string $state): string
    {
        return $this->host()->url().'/site/oauth2/authorize?'.http_build_query([
            'client_id' => $this->config('client_id'),
            'response_type' => 'code',
            'state' => $state,
        ]);
    }

    public function requestToken(string $code): AccessToken
    {
        $token = $this->token(['grant_type' => 'authorization_code', 'code' => $code]);
        $user = Http::baseUrl($this->apiUrl())->withToken($token['access_token'])->acceptJson()->throw()->get('user');

        return new AccessToken(
            $token['access_token'],
            $token['refresh_token'],
            now()->addSeconds($token['expires_in']),
            (string) ($user->json('nickname') ?? $user->json('display_name')),
        );
    }

    public function repositories(CodeHostConnection $connection): array
    {
        /** @var list<array{uuid: string, full_name: string, links: array{html: array{href: string}}}> $repositories */
        $repositories = $this->api($connection)->throw()->get('repositories', [
            'role' => 'member',
            'pagelen' => 100,
            'sort' => '-updated_on',
        ])->json('values');

        return array_map(fn(array $repository): RemoteRepository => new RemoteRepository(
            $repository['uuid'],
            $repository['full_name'],
            $repository['links']['html']['href'],
        ), $repositories);
    }

    public function repository(CodeHostConnection $connection, string $fullName): ?RemoteRepository
    {
        $response = $this->api($connection)->get("repositories/{$fullName}");

        if ($response->notFound()) {
            return null;
        }

        $response->throw();

        return new RemoteRepository((string) $response->json('uuid'), (string) $response->json('full_name'), (string) $response->json('links.html.href'));
    }

    public function createWebhook(Repository $repository, string $url): string
    {
        return (string) $this->api($repository->connection)->throw()->post("repositories/{$repository->full_name}/hooks", [
            'description' => 'Taskboard',
            'url' => $url,
            'active' => true,
            'secret' => $repository->webhook_secret,
            'events' => self::EVENTS,
        ])->json('uuid');
    }

    public function deleteWebhook(Repository $repository): void
    {
        $response = $this->api($repository->connection)->delete("repositories/{$repository->full_name}/hooks/".rawurlencode((string) $repository->webhook_id));

        if (! $response->notFound()) {
            $response->throw();
        }
    }

    public function verifies(Request $request, Repository $repository): bool
    {
        return $this->signed($request, $repository, 'X-Hub-Signature');
    }

    public function events(Request $request): array
    {
        return match ($request->header('X-Event-Key')) {
            'repo:push' => $this->push($request),
            'repo:commit_status_created', 'repo:commit_status_updated' => $this->checks($request),
            'pullrequest:created', 'pullrequest:updated', 'pullrequest:fulfilled', 'pullrequest:rejected' => [$this->pullRequest($request)],
            'pullrequest:approved' => [$this->pullRequest($request), new PullRequestReviewed($request->integer('pullrequest.id'), ReviewStatus::Approved)],
            'pullrequest:changes_request_created' => [$this->pullRequest($request), new PullRequestReviewed($request->integer('pullrequest.id'), ReviewStatus::ChangesRequested)],
            'pullrequest:unapproved', 'pullrequest:changes_request_removed' => [$this->pullRequest($request), new PullRequestReviewed($request->integer('pullrequest.id'), null)],
            default => [],
        };
    }

    public function newPullRequestUrl(Repository $repository, string $branch): string
    {
        return "{$repository->url}/pull-requests/new?".http_build_query(['source' => $branch]);
    }

    protected function host(): CodeHost
    {
        return CodeHost::Bitbucket;
    }

    protected function apiUrl(): string
    {
        return 'https://api.bitbucket.org/2.0';
    }

    protected function refreshToken(CodeHostConnection $connection): AccessToken
    {
        $token = $this->token(['grant_type' => 'refresh_token', 'refresh_token' => $connection->refresh_token]);

        return new AccessToken($token['access_token'], $token['refresh_token'], now()->addSeconds($token['expires_in']), $connection->account);
    }

    /**
     * @param  array<string, string|null>  $grant
     * @return array{access_token: string, refresh_token: string, expires_in: int}
     */
    private function token(array $grant): array
    {
        /** @var array{access_token: string, refresh_token: string, expires_in: int} */
        return Http::asForm()
            ->acceptJson()
            ->withBasicAuth($this->config('client_id'), $this->config('client_secret'))
            ->throw()
            ->post($this->host()->url().'/site/oauth2/access_token', $grant)
            ->json();
    }

    /**
     * @return list<BranchPushed|BranchDeleted>
     */
    private function push(Request $request): array
    {
        /** @var list<array{new: array{type: string, name: string, target: array{date: string}}|null, old: array{type: string, name: string}|null, commits?: list<array{message: string}>}> $changes */
        $changes = $request->input('push.changes', []);
        $events = [];

        foreach ($changes as $change) {
            $new = $change['new'];
            $old = $change['old'];

            if ($new === null && $old !== null && $old['type'] === 'branch') {
                $events[] = new BranchDeleted($old['name']);
            }

            if ($new !== null && $new['type'] === 'branch') {
                $commits = $change['commits'] ?? [];
                $events[] = new BranchPushed($new['name'], count($commits), array_column($commits, 'message'), CarbonImmutable::parse($new['target']['date']));
            }
        }

        return $events;
    }

    private function pullRequest(Request $request): PullRequestChanged
    {
        $state = match ($request->input('pullrequest.state')) {
            'MERGED' => PullRequestState::Merged,
            'DECLINED', 'SUPERSEDED' => PullRequestState::Declined,
            default => $request->boolean('pullrequest.draft') ? PullRequestState::Draft : PullRequestState::Open,
        };

        return new PullRequestChanged(
            $request->integer('pullrequest.id'),
            (string) $request->input('pullrequest.title'),
            (string) $request->input('pullrequest.source.branch.name'),
            (string) $request->input('pullrequest.destination.branch.name'),
            $state,
            (string) ($request->input('pullrequest.author.nickname') ?? $request->input('pullrequest.author.display_name')),
            (string) $request->input('pullrequest.links.html.href'),
        );
    }

    /**
     * @return list<ChecksChanged>
     */
    private function checks(Request $request): array
    {
        $status = match ($request->input('commit_status.state')) {
            'INPROGRESS' => CheckStatus::Running,
            'SUCCESSFUL' => CheckStatus::Passed,
            'FAILED', 'STOPPED' => CheckStatus::Failed,
            default => null,
        };
        $branch = $request->input('commit_status.refname');

        return $status === null || ! is_string($branch) ? [] : [new ChecksChanged($branch, $status)];
    }
}
