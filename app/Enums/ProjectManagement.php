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
            self::Team => __('Team-managed'),
            self::Company => __('Company-managed'),
        };
    }

    public function description(): string
    {
        return match ($this) {
            self::Team => __('Your team controls its own workflow and settings.'),
            self::Company => __('Admins share a workflow and settings across projects.'),
        };
    }
}
