<?php

declare(strict_types = 1);

use App\Http\Controllers\ColumnController;
use App\Http\Controllers\ColumnOrderController;
use App\Http\Controllers\CommentController;
use App\Http\Controllers\IssueAssigneeController;
use App\Http\Controllers\IssueController;
use App\Http\Controllers\IssuePlacementController;
use App\Http\Controllers\IssueReleaseController;
use App\Http\Controllers\IssueSprintController;
use App\Http\Controllers\IssueStatusController;
use App\Http\Controllers\ProjectBacklogController;
use App\Http\Controllers\ProjectBoardController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\ProjectStarController;
use App\Http\Controllers\ReleaseController;
use App\Http\Controllers\ReleasePublicationController;
use App\Http\Controllers\SprintActivationController;
use App\Http\Controllers\SprintCompletionController;
use App\Http\Controllers\SprintController;
use App\Http\Controllers\SubtaskController;
use Illuminate\Support\Facades\Route;

Route::redirect('/', '/projects')->name('home');

Route::middleware(['auth', 'verified'])->group(function (): void {
    Route::resource('projects', ProjectController::class)->only(['index', 'create', 'store']);

    Route::prefix('projects/{project}')->name('projects.')->scopeBindings()->group(function (): void {
        Route::post('star', [ProjectStarController::class, 'store'])->name('star.store');
        Route::delete('star', [ProjectStarController::class, 'destroy'])->name('star.destroy');
        Route::get('board', [ProjectBoardController::class, 'show'])->name('board.show');
        Route::get('backlog', [ProjectBacklogController::class, 'show'])->name('backlog.show');
        Route::post('issues', [IssueController::class, 'store'])->name('issues.store');
        Route::delete('issues', [IssueController::class, 'destroy'])->name('issues.destroy');
        Route::patch('issues/{issue}', [IssueController::class, 'update'])->name('issues.update');
        Route::resource('issues.subtasks', SubtaskController::class)->only(['store', 'update', 'destroy']);
        Route::resource('issues.comments', CommentController::class)->only(['store', 'destroy']);
        Route::put('issue-sprint', [IssueSprintController::class, 'update'])->name('issue-sprint.update');
        Route::put('issue-status', [IssueStatusController::class, 'update'])->name('issue-status.update');
        Route::put('issue-assignee', [IssueAssigneeController::class, 'update'])->name('issue-assignee.update');
        Route::post('sprints', [SprintController::class, 'store'])->name('sprints.store');
        Route::post('sprints/{sprint}/activation', [SprintActivationController::class, 'store'])->name('sprints.activation.store');
        Route::post('sprints/{sprint}/completion', [SprintCompletionController::class, 'store'])->name('sprints.completion.store');
        Route::put('issues/{issue}/placement', [IssuePlacementController::class, 'update'])->name('issues.placement.update');
        Route::resource('columns', ColumnController::class)->only(['store', 'update', 'destroy']);
        Route::get('releases', [ReleaseController::class, 'index'])->name('releases.index');
        Route::post('releases', [ReleaseController::class, 'store'])->name('releases.store');
        Route::post('releases/{release}/publication', [ReleasePublicationController::class, 'store'])->name('releases.publication.store');
        Route::put('issues/{issue}/releases', [IssueReleaseController::class, 'update'])->name('issues.releases.update');
        Route::put('column-order', [ColumnOrderController::class, 'update'])->name('column-order.update');
    });
});

require __DIR__.'/settings.php';
