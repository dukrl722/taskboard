<?php

declare(strict_types = 1);

namespace App\Enums;

enum IssueType: string
{
    case Story = 'story';
    case Task = 'task';
    case Bug = 'bug';

    public function label(): string
    {
        return match ($this) {
            self::Story => 'Story',
            self::Task => 'Task',
            self::Bug => 'Bug',
        };
    }
}
