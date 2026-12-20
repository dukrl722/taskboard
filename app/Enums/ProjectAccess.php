<?php

declare(strict_types = 1);

namespace App\Enums;

enum ProjectAccess: string
{
    case Open = 'open';
    case Limited = 'limited';
    case Private = 'private';

    public function label(): string
    {
        return match ($this) {
            self::Open => __('Open'),
            self::Limited => __('Limited'),
            self::Private => __('Private'),
        };
    }

    public function defaultRole(): ?ProjectRole
    {
        return match ($this) {
            self::Open => ProjectRole::Member,
            self::Limited => ProjectRole::Viewer,
            self::Private => null,
        };
    }

    public function description(): string
    {
        return match ($this) {
            self::Open => __('Anyone in your organization can view and create items.'),
            self::Limited => __('Anyone can view; only members can create and edit items.'),
            self::Private => __('Only project members can view and edit.'),
        };
    }
}
