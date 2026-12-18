<?php

declare(strict_types = 1);

namespace App\CodeHosts;

use App\Enums\CheckStatus;

final readonly class ChecksChanged
{
    public function __construct(
        public string $branch,
        public CheckStatus $status,
    ) {}
}
