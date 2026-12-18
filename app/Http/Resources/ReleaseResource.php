<?php

declare(strict_types = 1);

namespace App\Http\Resources;

use App\Models\Issue;
use App\Models\Release;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Release
 */
class ReleaseResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'description' => $this->description,
            'due_on' => $this->due_on?->toDateString(),
            'released_on' => $this->released_on?->toDateString(),
            'status' => $this->status(),
            'issues' => $this->issues->map(fn(Issue $issue): array => [
                'id' => $issue->id,
                'key' => "{$this->project->key}-{$issue->number}",
                'title' => $issue->title,
                'type' => $issue->type,
                'column_id' => $issue->column_id,
            ]),
        ];
    }
}
