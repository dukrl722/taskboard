<?php

declare(strict_types = 1);

namespace App\Enums;

enum SprintStatus: string
{
    case Future = 'future';
    case Active = 'active';
    case Closed = 'closed';
}
