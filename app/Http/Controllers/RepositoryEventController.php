<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\RecordRepositoryEvents;
use App\Models\Repository;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RepositoryEventController extends Controller
{
    public function store(Request $request, Repository $repository, RecordRepositoryEvents $record): Response
    {
        $driver = $repository->connection->provider->driver();

        abort_unless($driver->verifies($request, $repository), Response::HTTP_UNAUTHORIZED);

        $record->handle($repository, $driver->events($request));

        return response()->noContent();
    }
}
