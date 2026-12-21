<?php

declare(strict_types = 1);

namespace App\Http\Middleware;

use App\Enums\Palette;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\View;
use Symfony\Component\HttpFoundation\Response;

class HandleAppearance
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        View::share('appearance', $request->cookie('appearance') ?? 'system');
        $palette = $request->cookie('palette');

        View::share('backgroundAnimation', $request->cookie('background_animation') === 'off' ? 'off' : 'on');
        View::share('palette', (is_string($palette) ? Palette::tryFrom($palette) : null) ?? Palette::Blue);

        return $next($request);
    }
}
