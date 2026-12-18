<?php

declare(strict_types = 1);

namespace App\CodeHosts;

use App\Enums\CodeHost;
use App\Models\CodeHostConnection;
use App\Models\Repository;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

abstract class CodeHostDriver
{
    abstract public function authorizationUrl(string $state): string;

    abstract public function requestToken(string $code): AccessToken;

    /**
     * @return list<RemoteRepository>
     */
    abstract public function repositories(CodeHostConnection $connection): array;

    abstract public function repository(CodeHostConnection $connection, string $fullName): ?RemoteRepository;

    abstract public function createWebhook(Repository $repository, string $url): string;

    abstract public function deleteWebhook(Repository $repository): void;

    abstract public function verifies(Request $request, Repository $repository): bool;

    /**
     * @return list<BranchPushed|BranchDeleted|PullRequestChanged|PullRequestReviewed|ChecksChanged>
     */
    abstract public function events(Request $request): array;

    abstract public function newPullRequestUrl(Repository $repository, string $branch): string;

    abstract protected function host(): CodeHost;

    abstract protected function apiUrl(): string;

    protected function refreshToken(CodeHostConnection $connection): AccessToken
    {
        throw new CodeHostException("{$this->host()->label()} tokens cannot be refreshed.");
    }

    protected function api(CodeHostConnection $connection): PendingRequest
    {
        if ($connection->refresh_token !== null && $connection->token_expires_at?->subMinute()->isPast()) {
            $token = $this->refreshToken($connection);

            $connection->update([
                'access_token' => $token->token,
                'refresh_token' => $token->refreshToken,
                'token_expires_at' => $token->expiresAt,
            ]);
        }

        return Http::baseUrl($this->apiUrl())->withToken($connection->access_token)->acceptJson();
    }

    protected function redirectUri(): string
    {
        return route('code-hosts.callback', $this->host());
    }

    protected function config(string $key): string
    {
        return (string) config("services.{$this->host()->value}.{$key}");
    }

    protected function signed(Request $request, Repository $repository, string $header): bool
    {
        $expected = 'sha256='.hash_hmac('sha256', $request->getContent(), $repository->webhook_secret);

        return hash_equals($expected, (string) $request->header($header));
    }

    protected function branchName(string $ref): ?string
    {
        return str_starts_with($ref, 'refs/heads/') ? mb_substr($ref, 11) : null;
    }
}
