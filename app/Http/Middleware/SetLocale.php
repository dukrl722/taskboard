<?php

declare(strict_types = 1);

namespace App\Http\Middleware;

use App\Enums\Locale;
use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SetLocale
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $locale = $user instanceof User && $user->locale instanceof Locale
            ? $user->locale
            : Locale::tryFrom((string) $request->getPreferredLanguage(array_column(Locale::cases(), 'value')));

        app()->setLocale(($locale ?? Locale::English)->value);

        return $next($request);
    }
}
