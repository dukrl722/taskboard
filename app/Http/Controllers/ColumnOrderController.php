<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\ReorderColumns;
use App\Http\Requests\UpdateColumnOrderRequest;
use App\Models\Project;
use Illuminate\Http\RedirectResponse;

class ColumnOrderController extends Controller
{
    public function update(UpdateColumnOrderRequest $request, Project $project, ReorderColumns $reorderColumns): RedirectResponse
    {
        $reorderColumns->handle($project, $request->columnIds());

        return back();
    }
}
