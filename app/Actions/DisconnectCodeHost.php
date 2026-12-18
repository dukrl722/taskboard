<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Models\CodeHostConnection;

class DisconnectCodeHost
{
    public function __construct(private readonly UnlinkRepository $unlink) {}

    public function handle(CodeHostConnection $connection): void
    {
        foreach ($connection->repositories as $repository) {
            $this->unlink->handle($repository);
        }

        $connection->delete();
    }
}
