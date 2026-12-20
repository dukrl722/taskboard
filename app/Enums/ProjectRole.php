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
            self::Viewer => __('Viewer'),
            self::Member => __('Member'),
            self::Admin => __('Project admin'),
        };
    }

    public function description(): string
    {
        return match ($this) {
            self::Viewer => __('Sees items and comments but can’t change anything.'),
            self::Member => __('Creates, edits and moves items, and comments.'),
            self::Admin => __('Manages a project’s people, general access, columns, sprints and releases.'),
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
