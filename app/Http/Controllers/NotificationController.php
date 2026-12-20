<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class NotificationController extends Controller
{
    public function update(Request $request, string $notification): RedirectResponse
    {
        $user = $request->user();

        abort_if($user === null, Response::HTTP_UNAUTHORIZED);

        $record = $user->notifications()->findOrFail($notification);

        $record->markAsRead();

        $project = data_get($record->data, 'project.id');
        $key = data_get($record->data, 'issue.key');

        if (! is_int($project) || ! is_string($key)) {
            return back();
        }

        return to_route('projects.board.show', ['project' => $project, 'issue' => $key]);
    }
}
