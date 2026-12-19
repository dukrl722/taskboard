<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\BuildProjectReport;
use App\Models\Project;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProjectReportController extends Controller
{
    public function show(Request $request, Project $project, BuildProjectReport $buildReport): Response
    {
        return Inertia::render('projects/reports', [
            'project' => $project->only('id', 'name', 'key', 'template'),
            'can' => [
                'manage' => $request->user()?->can('manage', $project) ?? false,
            ],
            'report' => $buildReport->handle($project),
        ]);
    }
}
