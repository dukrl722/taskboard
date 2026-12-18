<?php

declare(strict_types = 1);

namespace App\Enums;

enum PullRequestState: string
{
    case Open = 'open';
    case Draft = 'draft';
    case Merged = 'merged';
    case Declined = 'declined';

    public function isOpen(): bool
    {
        return $this === self::Open || $this === self::Draft;
    }
}
