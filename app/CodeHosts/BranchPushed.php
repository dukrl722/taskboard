<?php

declare(strict_types = 1);

namespace App\CodeHosts;

use Carbon\CarbonImmutable;

final readonly class BranchPushed
{
    /**
     * @param  list<string>  $messages
     */
    public function __construct(
        public string $branch,
        public int $commits,
        public array $messages,
        public CarbonImmutable $at,
    ) {}
}
