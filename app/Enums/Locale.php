<?php

declare(strict_types = 1);

namespace App\Enums;

enum Locale: string
{
    case English = 'en';
    case Portuguese = 'pt_BR';
    case Spanish = 'es';

    public function label(): string
    {
        return match ($this) {
            self::English => 'English',
            self::Portuguese => 'Português (Brasil)',
            self::Spanish => 'Español',
        };
    }
}
