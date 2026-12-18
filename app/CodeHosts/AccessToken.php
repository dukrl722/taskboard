<?php

declare(strict_types = 1);

namespace App\CodeHosts;

use Carbon\CarbonImmutable;

final readonly class AccessToken
{
    public function __construct(
        public string $token,
        public ?string $refreshToken,
        public ?CarbonImmutable $expiresAt,
        public string $account,
    ) {}
}
