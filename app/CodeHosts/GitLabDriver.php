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

class GitLabDriver extends CodeHostDriver
{
    public function authorizationUrl(string $state): string
    {
        return $this->host()->url().'/oauth/authorize?'.http_build_query([
            'client_id' => $this->config('client_id'),
            'redirect_uri' => $this->redirectUri(),
            'response_type' => 'code',
            'scope' => 'api',
            'state' => $state,
        ]);
    }

    public function requestToken(string $code): AccessToken
    {
        $token = $this->token(['grant_type' => 'authorization_code', 'code' => $code]);
        $account = Http::baseUrl($this->apiUrl())->withToken($token['access_token'])->acceptJson()->throw()->get('user')->json('username');

        return new AccessToken($token['access_token'], $token['refresh_token'], now()->addSeconds($token['expires_in']), (string) $account);
    }

    public function repositories(CodeHostConnection $connection): array
    {
        /** @var list<array{id: int, path_with_namespace: string, web_url: string}> $projects */
        $projects = $this->api($connection)->throw()->get('projects', [
            'membership' => 'true',
            'simple' => 'true',
            'per_page' => 100,
            'order_by' => 'last_activity_at',
        ])->json();

        return array_map(fn(array $project): RemoteRepository => new RemoteRepository(
            (string) $project['id'],
            $project['path_with_namespace'],
            $project['web_url'],
        ), $projects);
    }

    public function repository(CodeHostConnection $connection, string $fullName): ?RemoteRepository
    {
        $response = $this->api($connection)->get('projects/'.rawurlencode($fullName));

        if ($response->notFound()) {
            return null;
        }

        $response->throw();

        return new RemoteRepository((string) $response->json('id'), (string) $response->json('path_with_namespace'), (string) $response->json('web_url'));
    }

    public function createWebhook(Repository $repository, string $url): string
    {
        return (string) $this->api($repository->connection)->throw()->post("projects/{$repository->external_id}/hooks", [
            'url' => $url,
            'token' => $repository->webhook_secret,
            'push_events' => true,
            'merge_requests_events' => true,
            'pipeline_events' => true,
            'enable_ssl_verification' => true,
        ])->json('id');
    }

    public function deleteWebhook(Repository $repository): void
    {
        $response = $this->api($repository->connection)->delete("projects/{$repository->external_id}/hooks/{$repository->webhook_id}");

        if (! $response->notFound()) {
            $response->throw();
        }
    }

    public function verifies(Request $request, Repository $repository): bool
    {
        return hash_equals($repository->webhook_secret, (string) $request->header('X-Gitlab-Token'));
    }

    public function events(Request $request): array
    {
        return match ($request->header('X-Gitlab-Event')) {
            'Push Hook' => $this->push($request),
            'Merge Request Hook' => $this->mergeRequest($request),
            'Pipeline Hook' => $this->pipeline($request),
            default => [],
        };
    }

    public function newPullRequestUrl(Repository $repository, string $branch): string
    {
        return "{$repository->url}/-/merge_requests/new?".http_build_query(['merge_request' => ['source_branch' => $branch]]);
    }

    protected function host(): CodeHost
    {
        return CodeHost::GitLab;
    }

    protected function apiUrl(): string
    {
        return $this->host()->url().'/api/v4';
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
        return Http::asForm()->acceptJson()->throw()->post($this->host()->url().'/oauth/token', [
            ...$grant,
            'client_id' => $this->config('client_id'),
            'client_secret' => $this->config('client_secret'),
            'redirect_uri' => $this->redirectUri(),
        ])->json();
    }

    /**
     * @return list<BranchPushed|BranchDeleted>
     */
    private function push(Request $request): array
    {
        $branch = $this->branchName((string) $request->input('ref'));

        if ($branch === null) {
            return [];
        }

        if ($request->input('after') === str_repeat('0', 40)) {
            return [new BranchDeleted($branch)];
        }

        /** @var list<array{message: string, timestamp: string}> $commits */
        $commits = $request->input('commits', []);
        $last = end($commits);

        return [new BranchPushed(
            $branch,
            $request->integer('total_commits_count'),
            array_column($commits, 'message'),
            $last === false ? CarbonImmutable::now() : CarbonImmutable::parse($last['timestamp']),
        )];
    }

    /**
     * @return list<PullRequestChanged|PullRequestReviewed>
     */
    private function mergeRequest(Request $request): array
    {
        $number = $request->integer('object_attributes.iid');
        $state = match ($request->input('object_attributes.state')) {
            'merged' => PullRequestState::Merged,
            'closed', 'locked' => PullRequestState::Declined,
            default => $request->boolean('object_attributes.draft') ? PullRequestState::Draft : PullRequestState::Open,
        };

        $events = [new PullRequestChanged(
            $number,
            (string) $request->input('object_attributes.title'),
            (string) $request->input('object_attributes.source_branch'),
            (string) $request->input('object_attributes.target_branch'),
            $state,
            (string) $request->input('user.username'),
            (string) $request->input('object_attributes.url'),
        )];

        return match ($request->input('object_attributes.action')) {
            'approved' => [...$events, new PullRequestReviewed($number, ReviewStatus::Approved)],
            'unapproved' => [...$events, new PullRequestReviewed($number, null)],
            default => $events,
        };
    }

    /**
     * @return list<ChecksChanged>
     */
    private function pipeline(Request $request): array
    {
        $status = match ($request->input('object_attributes.status')) {
            'created', 'waiting_for_resource', 'preparing', 'pending', 'running' => CheckStatus::Running,
            'success' => CheckStatus::Passed,
            'failed' => CheckStatus::Failed,
            default => null,
        };

        if ($status === null || $request->boolean('object_attributes.tag')) {
            return [];
        }

        return [new ChecksChanged((string) $request->input('object_attributes.ref'), $status)];
    }
}
