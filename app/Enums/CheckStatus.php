<?php

declare(strict_types = 1);

namespace App\Enums;

enum CheckStatus: string
{
    case Running = 'running';
    case Passed = 'passed';
    case Failed = 'failed';
}
