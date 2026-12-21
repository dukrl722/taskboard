<?php

declare(strict_types = 1);

use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\Admin\UserRoleController;
use App\Http\Controllers\AttachmentController;
use App\Http\Controllers\CodeHostAuthorizationController;
use App\Http\Controllers\CodeHostCallbackController;
use App\Http\Controllers\CodeHostConnectionController;
use App\Http\Controllers\ColumnController;
use App\Http\Controllers\ColumnOrderController;
use App\Http\Controllers\CommentController;
use App\Http\Controllers\DescriptionImageController;
use App\Http\Controllers\EpicController;
use App\Http\Controllers\IssueAssigneeController;
use App\Http\Controllers\IssueController;
use App\Http\Controllers\IssueEpicController;
use App\Http\Controllers\IssuePlacementController;
use App\Http\Controllers\IssueReleaseController;
use App\Http\Controllers\IssueSprintController;
use App\Http\Controllers\IssueStatusController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\NotificationReadingController;
use App\Http\Controllers\ProjectAccessController;
use App\Http\Controllers\ProjectBacklogController;
use App\Http\Controllers\ProjectBoardController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\ProjectIntegrationController;
use App\Http\Controllers\ProjectMemberController;
use App\Http\Controllers\ProjectReportController;
use App\Http\Controllers\ProjectStarController;
use App\Http\Controllers\ReleaseController;
use App\Http\Controllers\ReleaseIssueController;
use App\Http\Controllers\ReleasePublicationController;
use App\Http\Controllers\RepositoryController;
use App\Http\Controllers\RepositoryEventController;
use App\Http\Controllers\SprintActivationController;
use App\Http\Controllers\SprintCompletionController;
use App\Http\Controllers\SprintController;
use App\Http\Controllers\SubtaskController;
use App\Http\Controllers\UserAvatarController;
use App\Http\Middleware\BroadcastProjectChange;
use App\Http\Middleware\RememberRecentProject;
use App\Models\Project;
use App\Models\User;
use Illuminate\Support\Facades\Route;

Route::redirect('/', '/projects')->name('home');

Route::middleware(['auth', 'verified'])->group(function (): void {
    Route::get('users/{user}/avatar', UserAvatarController::class)->name('users.avatar.show');
    Route::get('projects', [ProjectController::class, 'index'])->name('projects.index');
    Route::resource('projects', ProjectController::class)->only(['create', 'store'])->middleware('can:create,'.Project::class);

    Route::prefix('projects/{project}')->name('projects.')->scopeBindings()->middleware(['can:view,project', RememberRecentProject::class, BroadcastProjectChange::class])->group(function (): void {
        Route::post('star', [ProjectStarController::class, 'store'])->name('star.store');
        Route::delete('star', [ProjectStarController::class, 'destroy'])->name('star.destroy');
        Route::get('board', [ProjectBoardController::class, 'show'])->name('board.show');
        Route::get('backlog', [ProjectBacklogController::class, 'show'])->name('backlog.show');
        Route::get('releases', [ReleaseController::class, 'index'])->name('releases.index');
        Route::get('releases/{release}', [ReleaseController::class, 'show'])->name('releases.show');
        Route::get('reports', [ProjectReportController::class, 'show'])->name('reports.show');
        Route::resource('issues.attachments', AttachmentController::class)->only(['show']);

        Route::middleware('can:contribute,project')->group(function (): void {
            Route::post('issues', [IssueController::class, 'store'])->name('issues.store');
            Route::patch('issues/{issue}', [IssueController::class, 'update'])->name('issues.update');
            Route::resource('issues.subtasks', SubtaskController::class)->only(['store', 'update', 'destroy']);
            Route::resource('issues.comments', CommentController::class)->only(['store', 'destroy']);
            Route::resource('issues.attachments', AttachmentController::class)->only(['store', 'destroy']);
            Route::resource('issues.description-images', DescriptionImageController::class)->only(['store', 'destroy']);
            Route::put('issue-sprint', [IssueSprintController::class, 'update'])->name('issue-sprint.update');
            Route::put('issue-status', [IssueStatusController::class, 'update'])->name('issue-status.update');
            Route::put('issue-assignee', [IssueAssigneeController::class, 'update'])->name('issue-assignee.update');
            Route::put('issue-epic', [IssueEpicController::class, 'update'])->name('issue-epic.update');
            Route::resource('epics', EpicController::class)->only(['store', 'update']);
            Route::put('issues/{issue}/placement', [IssuePlacementController::class, 'update'])->name('issues.placement.update');
            Route::put('issues/{issue}/releases', [IssueReleaseController::class, 'update'])->name('issues.releases.update');
            Route::post('releases/{release}/issues', [ReleaseIssueController::class, 'store'])->name('releases.issues.store');
            Route::delete('releases/{release}/issues/{issue}', [ReleaseIssueController::class, 'destroy'])->name('releases.issues.destroy');
        });

        Route::middleware('can:manage,project')->group(function (): void {
            Route::delete('issues', [IssueController::class, 'destroy'])->name('issues.destroy');
            Route::resource('epics', EpicController::class)->only(['destroy']);
            Route::post('sprints', [SprintController::class, 'store'])->name('sprints.store');
            Route::post('sprints/{sprint}/activation', [SprintActivationController::class, 'store'])->name('sprints.activation.store');
            Route::post('sprints/{sprint}/completion', [SprintCompletionController::class, 'store'])->name('sprints.completion.store');
            Route::resource('columns', ColumnController::class)->only(['store', 'update', 'destroy']);
            Route::put('column-order', [ColumnOrderController::class, 'update'])->name('column-order.update');
            Route::post('releases', [ReleaseController::class, 'store'])->name('releases.store');
            Route::post('releases/{release}/publication', [ReleasePublicationController::class, 'store'])->name('releases.publication.store');
            Route::get('access', [ProjectAccessController::class, 'show'])->name('access.show');
            Route::put('access', [ProjectAccessController::class, 'update'])->name('access.update');
            Route::post('members', [ProjectMemberController::class, 'store'])->name('members.store');
            Route::put('members/{membership}', [ProjectMemberController::class, 'update'])->name('members.update')->middleware('can:update,membership');
            Route::delete('members/{membership}', [ProjectMemberController::class, 'destroy'])->name('members.destroy')->middleware('can:delete,membership');
            Route::get('integration', [ProjectIntegrationController::class, 'show'])->name('integration.show');
            Route::post('code-host/authorization', [CodeHostAuthorizationController::class, 'store'])->name('code-host.authorization.store');
            Route::put('code-host', [CodeHostConnectionController::class, 'update'])->name('code-host.update');
            Route::delete('code-host', [CodeHostConnectionController::class, 'destroy'])->name('code-host.destroy');
            Route::resource('repositories', RepositoryController::class)->only(['store', 'destroy']);
        });
    });

    Route::patch('notifications/{notification}', [NotificationController::class, 'update'])->name('notifications.update');
    Route::post('notifications/reading', [NotificationReadingController::class, 'store'])->name('notifications.reading.store');

    Route::get('code-hosts/{codeHost}/callback', [CodeHostCallbackController::class, 'show'])->name('code-hosts.callback');

    Route::prefix('admin')->name('admin.')->middleware('can:viewAny,'.User::class)->group(function (): void {
        Route::resource('users', UserController::class)->only(['index', 'store', 'update', 'destroy'])->middlewareFor('destroy', 'can:delete,user');
        Route::put('users/{user}/role', [UserRoleController::class, 'update'])->name('users.role.update')->middleware('can:changeRole,user');
    });
});

Route::post('repositories/{repository}/events', [RepositoryEventController::class, 'store'])->name('repositories.events.store');

require __DIR__.'/settings.php';
