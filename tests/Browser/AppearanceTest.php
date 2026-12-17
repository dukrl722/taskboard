<?php

declare(strict_types = 1);

use App\Models\User;

use function Pest\Laravel\actingAs;

it('switches the color palette and keeps it after a reload', function (): void {
    actingAs(User::factory()->create());

    visit(route('appearance.edit'))
        ->click('@palette-forest')
        ->assertScript('document.documentElement.dataset.palette', 'forest')
        ->refresh()
        ->assertScript('document.documentElement.dataset.palette', 'forest')
        ->assertScript("document.querySelector('input[name=palette]:checked').value", 'forest')
        ->assertNoJavaScriptErrors();
});

it('switches to dark mode', function (): void {
    actingAs(User::factory()->create());

    visit(route('appearance.edit'))
        ->click('Dark')
        ->assertScript("document.documentElement.classList.contains('dark')", true);
});
