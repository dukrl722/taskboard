<?php

declare(strict_types = 1);

namespace Database\Seeders;

use App\Actions\CreateProject;
use App\Enums\EpicColor;
use App\Enums\IssuePriority;
use App\Enums\IssueType;
use App\Enums\ProjectAccess;
use App\Enums\ProjectManagement;
use App\Enums\ProjectRole;
use App\Enums\ProjectTemplate;
use App\Enums\SprintStatus;
use App\Enums\UserRole;
use App\Models\Issue;
use App\Models\Project;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /** @var array<string, list<array{string, string, string, string, string|null, string}>> */
    private const array SPRINTS = [
        'MH' => [
            ['s14', 'Sprint 14', '2026-12-08', '2026-12-19', 'Ship 2FA login and stabilize the orders list', 'active'],
            ['s15', 'Sprint 15', '2026-12-22', '2027-01-08', 'Exports and notifications', 'future'],
            ['s16', 'Sprint 16', '2027-01-11', '2027-01-22', 'Client portal, part 1', 'future'],
        ],
        'APP' => [
            ['s1', 'APP Sprint 7', '2026-12-14', '2026-12-25', 'Offline mode beta', 'active'],
            ['s2', 'APP Sprint 8', '2026-12-28', '2027-01-08', null, 'future'],
        ],
        'BIL' => [
            ['s1', 'BIL Sprint 3', '2026-12-10', '2026-12-23', 'Recurring invoices', 'active'],
        ],
        'WEB' => [
            ['s1', 'WEB Sprint 1', '2027-01-04', '2027-01-15', 'New pricing page', 'future'],
        ],
    ];

    /** @var array<string, list<array{int, string, string, string, int, string, int, list<string>, string}>> */
    /**
     * @var list<array{string, string, string, string|null, list<int>}>
     */
    private const array RELEASES = [
        ['v1.4.0', '2FA login and list stability', '2026-12-19', null, [104, 105, 107, 109, 110, 111]],
        ['v1.5.0', 'Exports and notifications', '2027-01-16', null, [101, 103, 102, 106, 108]],
        ['v1.3.0', 'Client registration and CI', '2026-12-05', '2026-12-05', [112, 113, 114]],
    ];

    /**
     * @var list<array{string, EpicColor, string, string|null, list<int>}>
     */
    private const array EPICS = [
        ['Account security', EpicColor::Purple, 'Sign-in protection for every account: two-factor login and recovery codes.', '2026-12-19', [104]],
        ['Orders and reports', EpicColor::Blue, 'Faster order screens and the reports finance asks for every month.', '2027-01-16', [101, 105, 107, 109, 119]],
        ['Notifications', EpicColor::Green, 'Tell clients and the team what changed, by email and inside the app.', '2027-01-08', [103, 111, 115, 116]],
        ['Client portal', EpicColor::Amber, 'A place where clients follow their orders and get their invoices.', '2027-01-22', [113, 117, 118, 122]],
        ['Platform', EpicColor::Pink, 'Infrastructure, CI and dependency work that keeps the app healthy.', null, [102, 106, 108, 112, 121]],
    ];

    private const array ISSUES = [
        'MH' => [
            [104, 'To Do', 'Two-factor authentication login', 'story', 3, 'ana', 8, ['auth', 'frontend'], 's14'],
            [105, 'To Do', '500 error when filtering clients by date', 'bug', 3, 'bru', 2, ['api'], 's14'],
            [106, 'To Do', 'Create seeders for the staging environment', 'task', 2, 'car', 3, ['infra'], 's14'],
            [107, 'In Progress', 'Order details page', 'story', 2, 'ana', 5, ['frontend'], 's14'],
            [109, 'In Progress', 'Pagination duplicates items in the list', 'bug', 3, 'bru', 3, ['api'], 's14'],
            [110, 'In Review', 'Product search endpoint', 'story', 2, 'car', 5, ['api'], 's14'],
            [111, 'Change Request', 'Adjust the welcome email layout', 'task', 1, 'ana', 1, ['frontend'], 's14'],
            [108, 'QA', 'Migrate jobs to Laravel Horizon', 'task', 2, 'dan', 5, ['infra'], 's14'],
            [112, 'Done', 'Set up the CI pipeline', 'task', 2, 'dan', 3, ['infra'], 's14'],
            [113, 'Done', 'Client registration with tax ID validation', 'story', 3, 'car', 8, ['api', 'frontend'], 's14'],
            [114, 'Done', 'Logo cropped on mobile Safari', 'bug', 1, 'bru', 1, ['frontend'], 's14'],
            [101, 'To Do', 'Export orders to Excel', 'story', 2, 'bru', 5, ['reports'], 's15'],
            [103, 'To Do', 'Notification preferences screen', 'story', 2, 'ana', 8, ['frontend'], 's15'],
            [115, 'To Do', 'In-app notifications: panel and mark as read', 'story', 2, '', 8, ['notifications'], 's15'],
            [116, 'To Do', 'Order confirmation email', 'task', 2, 'car', 3, ['notifications'], 's15'],
            [117, 'To Do', 'Client portal: order history', 'story', 2, '', 8, ['client portal'], 's16'],
            [118, 'To Do', 'Client portal: reissue invoices', 'story', 2, '', 5, ['client portal'], 's16'],
            [102, 'To Do', 'Evaluate a Redis queue for sending emails', 'task', 1, 'dan', 3, ['infra'], ''],
            [119, 'To Do', 'Sales report by period', 'story', 1, '', 0, ['reports'], ''],
            [120, 'To Do', 'Delivery dates shown in the wrong time zone', 'bug', 2, '', 0, ['api'], ''],
            [121, 'To Do', 'Update Laravel dependencies', 'task', 1, '', 0, ['infra'], ''],
            [122, 'To Do', 'Dark mode in the client portal', 'story', 1, '', 0, ['client portal'], ''],
        ],
        'APP' => [
            [1, 'To Do', 'Cache orders for offline use', 'story', 3, 'bru', 8, ['offline'], 's1'],
            [2, 'In Progress', 'Sync queue when the connection returns', 'story', 3, 'dan', 8, ['offline'], 's1'],
            [3, 'In Progress', 'App crashes when the camera permission is denied', 'bug', 3, 'bru', 3, ['android'], 's1'],
            [4, 'In Review', 'Push notification settings screen', 'story', 2, 'ana', 5, ['notifications'], 's1'],
            [5, 'QA', 'Upgrade React Native', 'task', 2, 'dan', 3, ['infra'], 's1'],
            [6, 'Done', 'Fix login keyboard covering the button', 'bug', 2, 'bru', 1, ['ios'], 's1'],
            [7, 'Done', 'App icon for dark mode', 'task', 1, 'ana', 1, ['design'], 's1'],
            [8, 'To Do', 'Barcode scanner for deliveries', 'story', 2, '', 8, ['scanner'], 's2'],
            [9, 'To Do', 'Tablet layout', 'story', 1, '', 0, ['design'], ''],
        ],
        'BIL' => [
            [1, 'To Do', 'Recurring invoice scheduler', 'story', 3, 'car', 8, ['invoices'], 's1'],
            [2, 'In Progress', 'Retry failed card payments', 'story', 3, 'car', 5, ['payments'], 's1'],
            [3, 'In Review', 'Rounding error on tax totals', 'bug', 3, 'dan', 2, ['tax'], 's1'],
            [4, 'Done', 'Invoice PDF template', 'task', 2, 'ana', 3, ['invoices'], 's1'],
            [5, 'Done', 'Webhook for paid invoices', 'task', 2, 'car', 3, ['api'], 's1'],
            [6, 'To Do', 'Multi-currency support', 'story', 1, '', 13, ['payments'], ''],
        ],
        'WEB' => [
            [1, 'To Do', 'New pricing page', 'story', 2, 'dan', 5, ['pages'], 's1'],
            [2, 'To Do', 'Customer stories section', 'story', 1, 'ana', 3, ['pages'], 's1'],
            [3, 'To Do', 'Cookie banner copy', 'task', 1, '', 1, ['legal'], ''],
            [4, 'To Do', 'Broken link in the footer', 'bug', 2, '', 1, ['bug'], ''],
        ],
    ];

    public function run(): void
    {
        $user = User::factory()->create([
            'name' => 'Test User',
            'email' => 'test@example.com',
        ]);
        $user->update(['role' => UserRole::Admin]);

        $people = [
            'ana' => User::factory()->create(['name' => 'Ana Ribeiro', 'email' => 'ana@example.com']),
            'bru' => User::factory()->create(['name' => 'Bruno Lima', 'email' => 'bruno@example.com']),
            'car' => User::factory()->create(['name' => 'Carla Souza', 'email' => 'carla@example.com']),
            'dan' => User::factory()->create(['name' => 'Daniel Melo', 'email' => 'daniel@example.com']),
        ];

        $projects = [
            ['MH Portal', 'MH', '#3566c8', 'Customer portal for orders, billing and support', 'ana', true, ProjectAccess::Private, ['bru' => ProjectRole::Member, 'car' => ProjectRole::Member, 'dan' => ProjectRole::Viewer]],
            ['Mobile App', 'APP', '#0b7fb3', 'iOS and Android app for field teams', 'bru', true, ProjectAccess::Limited, ['dan' => ProjectRole::Member]],
            ['Billing Service', 'BIL', '#2f7d46', 'Invoices, payments and tax rules', 'car', false, ProjectAccess::Private, ['dan' => ProjectRole::Member]],
            ['Marketing Site', 'WEB', '#c23d68', 'Public website and landing pages', 'dan', false, ProjectAccess::Open, []],
        ];

        foreach ($projects as [$name, $key, $color, $description, $lead, $starred, $access, $members]) {
            $project = resolve(CreateProject::class)->handle([
                'name' => $name,
                'key' => $key,
                'description' => $description,
                'management' => ProjectManagement::Team,
                'access' => $access,
                'template' => ProjectTemplate::Scrum,
                'lead_id' => $people[$lead]->id,
            ]);
            $project->update(['color' => $color]);

            foreach ($members as $person => $role) {
                $project->memberships()->create(['user_id' => $people[$person]->id, 'role' => $role]);
            }

            if ($starred) {
                $project->starredBy()->attach($user);
            }

            $project->sprints()->delete();
            $this->seedIssues($project, self::ISSUES[$key], $this->seedSprints($project, self::SPRINTS[$key]), $people);
            $this->seedHistory($project);
        }

        $this->seedDetails($people);
    }

    /**
     * @param  array<string, User>  $people
     */
    private function seedDetails(array $people): void
    {
        $issue = Issue::query()->whereRelation('project', 'key', 'MH')->where('number', 104)->sole();

        $issue->update(['description' => <<<'TEXT'
            Users can turn on two-factor authentication with an authenticator app.

            1. Add a Security section to the profile page.
            2. Show a QR code and ask for a 6-digit code to confirm.
            3. Show recovery codes once, with a download button.
            TEXT]);

        foreach (['Security section on the profile page', 'QR code and confirmation step', 'Recovery codes'] as $position => $title) {
            $issue->subtasks()->create(['title' => $title, 'done' => $position === 0, 'position' => $position + 1]);
        }

        $issue->comments()->create([
            'user_id' => $people['dan']->id,
            'body' => 'Recovery codes should be shown only once.',
        ]);

        $project = Project::query()->where('key', 'MH')->sole();

        foreach (self::RELEASES as [$name, $description, $due, $released, $numbers]) {
            $release = $project->releases()->create([
                'name' => $name,
                'description' => $description,
                'due_on' => $due,
                'released_on' => $released,
            ]);
            $release->issues()->attach($project->issues()->whereIn('number', $numbers)->pluck('id'));
        }

        foreach (self::EPICS as [$name, $color, $description, $due, $numbers]) {
            $epic = $project->epics()->create([
                'name' => $name,
                'color' => $color,
                'description' => $description,
                'due_on' => $due,
            ]);
            $project->issues()->whereIn('number', $numbers)->update(['epic_id' => $epic->id]);
        }
    }

    private function seedHistory(Project $project): void
    {
        $now = CarbonImmutable::now();
        $start = $project->sprints()->where('status', SprintStatus::Active)->value('starts_on');
        $since = $start === null ? $now->subDays(13)->startOfDay() : CarbonImmutable::parse($start)->min($now);
        $columns = $project->columns()->pluck('id')->all();

        $project->issues()->each(function (Issue $issue) use ($columns, $since, $now): void {
            $target = (int) array_search($issue->column_id, $columns, true);
            $span = $since->diffInSeconds($now) * (0.15 + ($issue->number % 7) / 10);

            $issue->forceFill(['created_at' => $since])->save();
            $issue->transitions()->create(['column_id' => $columns[0], 'created_at' => $since]);

            for ($step = 1; $step <= $target; $step++) {
                $issue->transitions()->create([
                    'from_column_id' => $columns[$step - 1],
                    'column_id' => $columns[$step],
                    'created_at' => $since->addSeconds((int) ($span * ($step / $target) ** 0.7)),
                ]);
            }
        });
    }

    /**
     * @param  list<array{string, string, string, string, string|null, string}>  $sprints
     * @return array<string, int>
     */
    private function seedSprints(Project $project, array $sprints): array
    {
        $ids = [];

        foreach ($sprints as [$code, $name, $start, $end, $goal, $status]) {
            $ids[$code] = $project->sprints()->create([
                'name' => $name,
                'starts_on' => $start,
                'ends_on' => $end,
                'goal' => $goal,
                'status' => SprintStatus::from($status),
            ])->id;
        }

        return $ids;
    }

    /**
     * @param  list<array{int, string, string, string, int, string, int, list<string>, string}>  $issues
     * @param  array<string, int>  $sprints
     * @param  array<string, User>  $people
     */
    private function seedIssues(Project $project, array $issues, array $sprints, array $people): void
    {
        $columns = $project->columns()->pluck('id', 'name');

        foreach ($issues as $rank => [$number, $column, $title, $type, $priority, $assignee, $points, $labels, $sprint]) {
            $project->issues()->create([
                'column_id' => $columns[$column],
                'sprint_id' => $sprints[$sprint] ?? null,
                'number' => $number,
                'title' => $title,
                'type' => IssueType::from($type),
                'priority' => IssuePriority::from($priority),
                'points' => $points ?: null,
                'labels' => $labels,
                'assignee_id' => $assignee === '' ? null : $people[$assignee]->id,
                'reporter_id' => $people[$number % 3 === 0 ? 'ana' : 'dan']->id,
                'position' => $rank + 1,
                'rank' => $rank + 1,
            ]);
        }

        $project->update(['last_issue_number' => max([0, ...array_column($issues, 0)])]);
    }
}
