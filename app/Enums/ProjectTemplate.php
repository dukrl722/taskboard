<?php

declare(strict_types = 1);

namespace App\Enums;

enum ProjectTemplate: string
{
    case Kanban = 'kanban';
    case Scrum = 'scrum';

    public function label(): string
    {
        return match ($this) {
            self::Kanban => 'Kanban',
            self::Scrum => 'Scrum',
        };
    }

    public function description(): string
    {
        return match ($this) {
            self::Kanban => __('Visualize and advance your project forward using work items on a powerful board.'),
            self::Scrum => __('Plan work in sprints from a backlog and track progress toward each sprint goal.'),
        };
    }
}
