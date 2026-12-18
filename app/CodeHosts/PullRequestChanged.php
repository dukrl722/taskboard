<?php

declare(strict_types = 1);

namespace App\CodeHosts;

use App\Enums\PullRequestState;

final readonly class PullRequestChanged
{
    public function __construct(
        public int $number,
        public string $title,
        public string $sourceBranch,
        public string $targetBranch,
        public PullRequestState $state,
        public string $author,
        public string $url,
    ) {}
}
