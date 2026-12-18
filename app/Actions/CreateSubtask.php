<?php

declare(strict_types = 1);

namespace App\Actions;

use App\Models\Issue;
use App\Models\Subtask;

class CreateSubtask
{
    public function handle(Issue $issue, string $title): Subtask
    {
        return $issue->subtasks()->create([
            'title' => $title,
            'position' => (int) $issue->subtasks()->max('position') + 1,
        ]);
    }
}
