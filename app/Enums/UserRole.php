<?php

declare(strict_types = 1);

namespace App\Enums;

enum UserRole: string
{
    case Member = 'member';
    case Admin = 'admin';

    public function label(): string
    {
        return match ($this) {
            self::Admin => 'Administrator',
            self::Member => 'Member',
        };
    }

    public function description(): string
    {
        return match ($this) {
            self::Admin => 'Creates accounts and projects, and has full access to every project',
            self::Member => 'Works only in the projects you give them access to',
        };
    }
}
