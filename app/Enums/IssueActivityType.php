<?php

declare(strict_types = 1);

namespace App\Enums;

enum IssueActivityType: string
{
    case Mentioned = 'mentioned';
    case Assigned = 'assigned';
    case Commented = 'commented';
    case StatusChanged = 'status_changed';
}
