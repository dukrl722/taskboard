<?php

declare(strict_types = 1);

namespace App\Http\Resources;

use App\Models\Issue;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Issue
 */
class IssueResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'key' => "{$this->project->key}-{$this->number}",
            'title' => $this->title,
            'type' => $this->type,
            'priority' => $this->priority,
            'points' => $this->points,
            'labels' => $this->labels,
            'assignee_id' => $this->assignee_id,
            'column_id' => $this->column_id,
            'sprint_id' => $this->sprint_id,
        ];
    }
}
