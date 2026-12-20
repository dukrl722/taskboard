<?php

declare(strict_types = 1);

use App\Enums\Locale;
use App\Models\User;
use Inertia\Testing\AssertableInertia;

use function Pest\Laravel\actingAs;
use function Pest\Laravel\withHeader;

it('uses the language the person chose over the browser language', function (): void {
    actingAs(User::factory()->create(['locale' => Locale::Spanish]))
        ->withHeader('Accept-Language', 'pt-BR,pt;q=0.9')
        ->get(route('projects.index'))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page
            ->where('locale', 'es')
            ->where('translations.Projects', json_decode((string) file_get_contents(lang_path('es.json')), true)['Projects']));
});

it('follows the browser language until the person chooses one', function (string $header, string $locale): void {
    withHeader('Accept-Language', $header)
        ->get(route('login'))
        ->assertInertia(fn(AssertableInertia $page): AssertableInertia => $page->where('locale', $locale));
})->with([
    'portuguese' => ['pt-BR,pt;q=0.9,en;q=0.8', 'pt_BR'],
    'spanish' => ['es-AR,es;q=0.9', 'es'],
    'unsupported' => ['fr-FR,fr;q=0.9', 'en'],
]);
