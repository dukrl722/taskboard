<?php

declare(strict_types = 1);

namespace App\Enums;

enum IssuePriority: int
{
    case Low = 1;
    case Medium = 2;
    case High = 3;
}
