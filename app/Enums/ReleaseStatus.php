<?php

declare(strict_types = 1);

namespace App\Enums;

enum ReleaseStatus: string
{
    case Planned = 'planned';
    case InProgress = 'in_progress';
    case Released = 'released';

    public function label(): string
    {
        return match ($this) {
            self::Planned => __('Planned'),
            self::InProgress => __('In progress'),
            self::Released => __('Released'),
        };
    }
}
