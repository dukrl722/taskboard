<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\CreateColumn;
use App\Actions\DeleteColumn;
use App\Http\Requests\StoreColumnRequest;
use App\Http\Requests\UpdateColumnRequest;
use App\Models\Column;
use App\Models\Project;
use Illuminate\Http\RedirectResponse;

class ColumnController extends Controller
{
    public function store(StoreColumnRequest $request, Project $project, CreateColumn $createColumn): RedirectResponse
    {
        $createColumn->handle($project, $request->toData());

        return back();
    }

    public function update(UpdateColumnRequest $request, Project $project, Column $column): RedirectResponse
    {
        $column->update($request->toData());

        return back();
    }

    public function destroy(Project $project, Column $column, DeleteColumn $deleteColumn): RedirectResponse
    {
        $deleteColumn->handle($column);

        return back();
    }
}
