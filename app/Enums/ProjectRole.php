<?php

declare(strict_types = 1);

namespace App\Enums;

enum ProjectRole: string
{
    case Viewer = 'viewer';
    case Member = 'member';
    case Admin = 'admin';

    public function label(): string
    {
        return match ($this) {
            self::Viewer => 'Viewer',
            self::Member => 'Member',
            self::Admin => 'Project admin',
        };
    }

    public function description(): string
    {
        return match ($this) {
            self::Viewer => 'Sees items and comments but can’t change anything.',
            self::Member => 'Creates, edits and moves items, and comments.',
            self::Admin => 'Manages a project’s people, general access, columns, sprints and releases.',
        };
    }

    public function canContribute(): bool
    {
        return $this !== self::Viewer;
    }

    public function canManage(): bool
    {
        return $this === self::Admin;
    }
}
