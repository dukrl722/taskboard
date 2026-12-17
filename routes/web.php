<?php

declare(strict_types = 1);

use App\Http\Controllers\ProjectController;
use App\Http\Controllers\ProjectStarController;
use Illuminate\Support\Facades\Route;

Route::redirect('/', '/projects')->name('home');

Route::middleware(['auth', 'verified'])->group(function (): void {
    Route::resource('projects', ProjectController::class)->only(['index', 'create', 'store']);
    Route::post('projects/{project}/star', [ProjectStarController::class, 'store'])->name('projects.star.store');
    Route::delete('projects/{project}/star', [ProjectStarController::class, 'destroy'])->name('projects.star.destroy');
});

require __DIR__.'/settings.php';
