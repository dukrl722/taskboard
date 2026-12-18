<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\CreateIssue;
use App\Http\Requests\StoreIssueRequest;
use App\Models\Project;
use Illuminate\Http\RedirectResponse;
use Symfony\Component\HttpFoundation\Response;

class IssueController extends Controller
{
    public function store(StoreIssueRequest $request, Project $project, CreateIssue $createIssue): RedirectResponse
    {
        $column = $project->columns()->findOrFail($request->integer('column_id'));
        $user = $request->user();

        abort_if($user === null, Response::HTTP_UNAUTHORIZED);

        $createIssue->handle($column, $user, $request->toData());

        return back();
    }
}
