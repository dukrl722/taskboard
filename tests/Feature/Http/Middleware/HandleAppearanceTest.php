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

it('turns the animated background off when the cookie says so', function (): void {
    withUnencryptedCookie('background_animation', 'off')->get(route('login'))->assertSeeHtml('data-background-animation="off"');
});

it('keeps the animated background on for any other value', function (): void {
    withUnencryptedCookie('background_animation', '"><script>')->get(route('login'))->assertSeeHtml('data-background-animation="on"');
    get(route('login'))->assertSeeHtml('data-background-animation="on"');
});

it('uses the default palette without a cookie', function (): void {
    get(route('login'))->assertSeeHtml('data-palette="blue"');
});
