<?php

declare(strict_types = 1);

use App\Enums\Palette;

use function Pest\Laravel\get;
use function Pest\Laravel\withUnencryptedCookie;

it('applies the palette stored in the cookie', function (): void {
    withUnencryptedCookie('palette', Palette::Forest->value)->get(route('login'))->assertSeeHtml('data-palette="forest"');
});

it('falls back to the default palette when the cookie is unknown', function (): void {
    withUnencryptedCookie('palette', '"><script>')->get(route('login'))->assertSeeHtml('data-palette="blue"');
});

it('uses the default palette without a cookie', function (): void {
    get(route('login'))->assertSeeHtml('data-palette="blue"');
});
