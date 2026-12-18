<?php

declare(strict_types = 1);

namespace App\Actions;

use App\CodeHosts\CodeHostException;
use App\Models\Repository;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Log;

class UnlinkRepository
{
    public function handle(Repository $repository): void
    {
        if ($repository->webhook_id !== null) {
            try {
                $repository->connection->provider->driver()->deleteWebhook($repository);
            } catch (RequestException|ConnectionException|CodeHostException $exception) {
                Log::warning('Could not delete the webhook of an unlinked repository.', [
                    'repository' => $repository->full_name,
                    'provider' => $repository->connection->provider->value,
                    'error' => $exception->getMessage(),
                ]);
            }
        }

        $repository->delete();
    }
}
