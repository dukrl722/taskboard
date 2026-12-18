<?php

declare(strict_types = 1);

namespace App\CodeHosts;

use App\Enums\ReviewStatus;

final readonly class PullRequestReviewed
{
    public function __construct(
        public int $number,
        public ?ReviewStatus $review,
    ) {}
}
