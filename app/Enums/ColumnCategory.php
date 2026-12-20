<?php

declare(strict_types = 1);

namespace App\Enums;

enum ColumnCategory: string
{
    case ToDo = 'todo';
    case InProgress = 'in_progress';
    case Done = 'done';

    public function label(): string
    {
        return match ($this) {
            self::ToDo => __('To do'),
            self::InProgress => __('In progress'),
            self::Done => __('Done'),
        };
    }
}
