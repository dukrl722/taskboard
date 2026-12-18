<?php

declare(strict_types = 1);

use App\Http\Controllers\ColumnController;
use App\Http\Controllers\ColumnOrderController;
use App\Http\Controllers\IssueController;
use App\Http\Controllers\IssuePlacementController;
use App\Http\Controllers\ProjectBoardController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\ProjectStarController;
use Illuminate\Support\Facades\Route;

Route::redirect('/', '/projects')->name('home');

Route::middleware(['auth', 'verified'])->group(function (): void {
    Route::resource('projects', ProjectController::class)->only(['index', 'create', 'store']);

    Route::prefix('projects/{project}')->name('projects.')->scopeBindings()->group(function (): void {
        Route::post('star', [ProjectStarController::class, 'store'])->name('star.store');
        Route::delete('star', [ProjectStarController::class, 'destroy'])->name('star.destroy');
        Route::get('board', [ProjectBoardController::class, 'show'])->name('board.show');
        Route::post('issues', [IssueController::class, 'store'])->name('issues.store');
        Route::put('issues/{issue}/placement', [IssuePlacementController::class, 'update'])->name('issues.placement.update');
        Route::resource('columns', ColumnController::class)->only(['store', 'update', 'destroy']);
        Route::put('column-order', [ColumnOrderController::class, 'update'])->name('column-order.update');
    });
});

require __DIR__.'/settings.php';
