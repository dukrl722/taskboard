<?php

declare(strict_types = 1);

namespace App\Enums;

enum ProjectManagement: string
{
    case Team = 'team';
    case Company = 'company';

    public function label(): string
    {
        return match ($this) {
            self::Team => 'Team-managed',
            self::Company => 'Company-managed',
        };
    }

    public function description(): string
    {
        return match ($this) {
            self::Team => 'Your team controls its own workflow and settings.',
            self::Company => 'Admins share a workflow and settings across projects.',
        };
    }
}
