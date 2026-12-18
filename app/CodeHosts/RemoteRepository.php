<?php

declare(strict_types = 1);

namespace App\CodeHosts;

final readonly class RemoteRepository
{
    public function __construct(
        public string $externalId,
        public string $fullName,
        public string $url,
    ) {}
}
