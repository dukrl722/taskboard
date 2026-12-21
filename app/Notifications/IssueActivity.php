<?php

declare(strict_types = 1);

namespace App\Notifications;

use App\Enums\IssueActivityType;
use App\Models\Issue;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Notification;

class IssueActivity extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public IssueActivityType $type,
        public Issue $issue,
        public User $actor,
        public ?string $detail = null,
    ) {}

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['database', 'broadcast'];
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'kind' => $this->type->value,
            'actor' => ['id' => $this->actor->id, 'name' => $this->actor->name, 'avatar_url' => $this->actor->avatar_url],
            'project' => ['id' => $this->issue->project->id, 'name' => $this->issue->project->name],
            'issue' => [
                'id' => $this->issue->id,
                'key' => "{$this->issue->project->key}-{$this->issue->number}",
                'title' => $this->issue->title,
            ],
            'detail' => $this->detail,
        ];
    }
}
