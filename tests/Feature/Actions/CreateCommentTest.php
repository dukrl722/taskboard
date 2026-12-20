<?php

declare(strict_types = 1);

use App\Actions\CreateComment;
use App\Enums\IssueActivityType;
use App\Enums\ProjectAccess;
use App\Models\Column;
use App\Models\Issue;
use App\Models\Project;
use App\Models\ProjectMember;
use App\Models\User;
use App\Notifications\IssueActivity;
use Illuminate\Support\Facades\Notification;

beforeEach(fn() => Notification::fake());

it('notifies the people mentioned in a comment', function (): void {
    $issue = Issue::factory()->create();
    $ana = User::factory()->create(['name' => 'Ana Ribeiro']);
    $author = User::factory()->create();

    resolve(CreateComment::class)->handle($issue, $author, 'Can you check this, @Ana Ribeiro?');

    Notification::assertSentTo($ana, IssueActivity::class, fn(IssueActivity $notification): bool => $notification->type === IssueActivityType::Mentioned
        && $notification->issue->is($issue)
        && $notification->actor->is($author));
});

it('matches the longest name when one name starts another', function (): void {
    $issue = Issue::factory()->create();
    $ana = User::factory()->create(['name' => 'Ana']);
    $anaRibeiro = User::factory()->create(['name' => 'Ana Ribeiro']);

    resolve(CreateComment::class)->handle($issue, User::factory()->create(), '@Ana Ribeiro please review');

    Notification::assertSentTo($anaRibeiro, IssueActivity::class);
    Notification::assertNotSentTo($ana, IssueActivity::class);
});

it('does not notify mentioned people who cannot see the project', function (): void {
    $project = Project::factory()->create(['access' => ProjectAccess::Private]);
    $issue = Issue::factory()->for(Column::factory()->for($project))->create();
    $outsider = User::factory()->create(['name' => 'Bruno Lima']);
    $author = ProjectMember::factory()->for($project)->create()->user;

    resolve(CreateComment::class)->handle($issue, $author, '@Bruno Lima take a look');

    Notification::assertNotSentTo($outsider, IssueActivity::class);
});

it('tells the assignee and reporter about a new comment but not its author', function (): void {
    $assignee = User::factory()->create();
    $reporter = User::factory()->create();
    $issue = Issue::factory()->create(['assignee_id' => $assignee->id, 'reporter_id' => $reporter->id]);

    resolve(CreateComment::class)->handle($issue, $reporter, 'Any news?');

    Notification::assertSentTo($assignee, IssueActivity::class, fn(IssueActivity $notification): bool => $notification->type === IssueActivityType::Commented);
    Notification::assertNotSentTo($reporter, IssueActivity::class);
});

it('sends a mentioned assignee only the mention', function (): void {
    $assignee = User::factory()->create(['name' => 'Carla Souza']);
    $issue = Issue::factory()->create(['assignee_id' => $assignee->id]);

    resolve(CreateComment::class)->handle($issue, User::factory()->create(), '@Carla Souza ready?');

    Notification::assertSentToTimes($assignee, IssueActivity::class, 1);
    Notification::assertSentTo($assignee, IssueActivity::class, fn(IssueActivity $notification): bool => $notification->type === IssueActivityType::Mentioned);
});
