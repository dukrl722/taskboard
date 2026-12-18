<?php

declare(strict_types = 1);

namespace Database\Seeders;

use App\Actions\CreateProject;
use App\Enums\IssuePriority;
use App\Enums\IssueType;
use App\Enums\ProjectAccess;
use App\Enums\ProjectManagement;
use App\Enums\ProjectTemplate;
use App\Models\Project;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /** @var array<string, list<array{int, string, string, string, int, string, int, list<string>}>> */
    private const array ISSUES = [
        'MH' => [
            [104, 'To Do', 'Two-factor authentication login', 'story', 3, 'ana', 8, ['auth', 'frontend']],
            [105, 'To Do', '500 error when filtering clients by date', 'bug', 3, 'bru', 2, ['api']],
            [106, 'To Do', 'Create seeders for the staging environment', 'task', 2, 'car', 3, ['infra']],
            [107, 'In Progress', 'Order details page', 'story', 2, 'ana', 5, ['frontend']],
            [109, 'In Progress', 'Pagination duplicates items in the list', 'bug', 3, 'bru', 3, ['api']],
            [110, 'In Review', 'Product search endpoint', 'story', 2, 'car', 5, ['api']],
            [111, 'Change Request', 'Adjust the welcome email layout', 'task', 1, 'ana', 1, ['frontend']],
            [108, 'QA', 'Migrate jobs to Laravel Horizon', 'task', 2, 'dan', 5, ['infra']],
            [112, 'Done', 'Set up the CI pipeline', 'task', 2, 'dan', 3, ['infra']],
            [113, 'Done', 'Client registration with tax ID validation', 'story', 3, 'car', 8, ['api', 'frontend']],
            [114, 'Done', 'Logo cropped on mobile Safari', 'bug', 1, 'bru', 1, ['frontend']],
        ],
        'APP' => [
            [1, 'To Do', 'Cache orders for offline use', 'story', 3, 'bru', 8, ['offline']],
            [2, 'In Progress', 'Sync queue when the connection returns', 'story', 3, 'dan', 8, ['offline']],
            [3, 'In Progress', 'App crashes when the camera permission is denied', 'bug', 3, 'bru', 3, ['android']],
            [4, 'In Review', 'Push notification settings screen', 'story', 2, 'ana', 5, ['notifications']],
            [5, 'QA', 'Upgrade React Native', 'task', 2, 'dan', 3, ['infra']],
            [6, 'Done', 'Fix login keyboard covering the button', 'bug', 2, 'bru', 1, ['ios']],
            [7, 'Done', 'App icon for dark mode', 'task', 1, 'ana', 1, ['design']],
        ],
        'BIL' => [
            [1, 'To Do', 'Recurring invoice scheduler', 'story', 3, 'car', 8, ['invoices']],
            [2, 'In Progress', 'Retry failed card payments', 'story', 3, 'car', 5, ['payments']],
            [3, 'In Review', 'Rounding error on tax totals', 'bug', 3, 'dan', 2, ['tax']],
            [4, 'Done', 'Invoice PDF template', 'task', 2, 'ana', 3, ['invoices']],
            [5, 'Done', 'Webhook for paid invoices', 'task', 2, 'car', 3, ['api']],
        ],
        'WEB' => [],
    ];

    public function run(): void
    {
        $user = User::factory()->create([
            'name' => 'Test User',
            'email' => 'test@example.com',
        ]);

        $people = [
            'ana' => User::factory()->create(['name' => 'Ana Ribeiro', 'email' => 'ana@example.com']),
            'bru' => User::factory()->create(['name' => 'Bruno Lima', 'email' => 'bruno@example.com']),
            'car' => User::factory()->create(['name' => 'Carla Souza', 'email' => 'carla@example.com']),
            'dan' => User::factory()->create(['name' => 'Daniel Melo', 'email' => 'daniel@example.com']),
        ];

        $projects = [
            ['MH Portal', 'MH', '#3566c8', 'Customer portal for orders, billing and support', 'ana', true],
            ['Mobile App', 'APP', '#0b7fb3', 'iOS and Android app for field teams', 'bru', true],
            ['Billing Service', 'BIL', '#2f7d46', 'Invoices, payments and tax rules', 'car', false],
            ['Marketing Site', 'WEB', '#c23d68', 'Public website and landing pages', 'dan', false],
        ];

        foreach ($projects as [$name, $key, $color, $description, $lead, $starred]) {
            $project = resolve(CreateProject::class)->handle([
                'name' => $name,
                'key' => $key,
                'description' => $description,
                'management' => ProjectManagement::Team,
                'access' => ProjectAccess::Open,
                'template' => ProjectTemplate::Kanban,
                'lead_id' => $people[$lead]->id,
            ]);
            $project->update(['color' => $color]);

            if ($starred) {
                $project->starredBy()->attach($user);
            }

            $this->seedIssues($project, self::ISSUES[$key], $people);
        }
    }

    /**
     * @param  list<array{int, string, string, string, int, string, int, list<string>}>  $issues
     * @param  array<string, User>  $people
     */
    private function seedIssues(Project $project, array $issues, array $people): void
    {
        $columns = $project->columns()->pluck('id', 'name');

        foreach ($issues as $position => [$number, $column, $title, $type, $priority, $assignee, $points, $labels]) {
            $project->issues()->create([
                'column_id' => $columns[$column],
                'number' => $number,
                'title' => $title,
                'type' => IssueType::from($type),
                'priority' => IssuePriority::from($priority),
                'points' => $points,
                'labels' => $labels,
                'assignee_id' => $people[$assignee]->id,
                'reporter_id' => $people[$number % 3 === 0 ? 'ana' : 'dan']->id,
                'position' => $position + 1,
            ]);
        }

        $project->update(['last_issue_number' => max([0, ...array_column($issues, 0)])]);
    }
}
