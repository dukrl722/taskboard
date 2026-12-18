<?php

declare(strict_types = 1);

namespace App\Actions;

use App\CodeHosts\RemoteRepository;
use App\Models\CodeHostConnection;
use App\Models\Repository;
use Illuminate\Support\Str;
use Throwable;

class LinkRepository
{
    public function handle(CodeHostConnection $connection, string $fullName): ?Repository
    {
        $driver = $connection->provider->driver();
        $remote = $driver->repository($connection, $fullName);

        if (! $remote instanceof RemoteRepository) {
            return null;
        }

        $existing = $connection->repositories()->where('full_name', $remote->fullName)->first();

        if ($existing instanceof Repository) {
            return $existing;
        }

        $repository = $connection->repositories()->create([
            'external_id' => $remote->externalId,
            'full_name' => $remote->fullName,
            'url' => $remote->url,
            'webhook_secret' => Str::random(40),
        ]);

        try {
            $repository->update(['webhook_id' => $driver->createWebhook($repository, route('repositories.events.store', $repository))]);
        } catch (Throwable $exception) {
            $repository->delete();

            throw $exception;
        }

        return $repository;
    }
}
