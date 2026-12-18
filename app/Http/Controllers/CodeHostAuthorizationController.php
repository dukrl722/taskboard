<?php

declare(strict_types = 1);

namespace App\Http\Controllers;

use App\Actions\StartCodeHostAuthorization;
use App\Enums\CodeHost;
use App\Http\Requests\StoreCodeHostAuthorizationRequest;
use App\Models\Project;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class CodeHostAuthorizationController extends Controller
{
    public function store(StoreCodeHostAuthorizationRequest $request, Project $project, StartCodeHostAuthorization $start): Response
    {
        /** @var CodeHost $codeHost */
        $codeHost = $request->enum('code_host', CodeHost::class);

        return Inertia::location($start->handle($project, $codeHost, null));
    }
}
