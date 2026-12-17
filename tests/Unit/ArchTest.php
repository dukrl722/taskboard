<?php

declare(strict_types = 1);

use App\Http\Controllers\Controller;

arch('no debugging calls')
    ->expect(['dd', 'dump', 'ray', 'var_dump', 'die', 'exit'])
    ->not->toBeUsed();

arch('env is only read in config')
    ->expect('env')
    ->toOnlyBeUsedIn('config');

arch('models do not reach into the http layer')
    ->expect('App\Models')
    ->not->toUse('App\Http');

arch('actions do not use controllers')
    ->expect('App\Actions')
    ->not->toUse('App\Http\Controllers');

arch('controllers do not call other controllers')
    ->expect('App\Http\Controllers')
    ->not->toUse('App\Http\Controllers')
    ->ignoring(Controller::class);

arch('controllers are suffixed')
    ->expect('App\Http\Controllers')
    ->toHaveSuffix('Controller');

arch('middleware has a handle method')
    ->expect('App\Http\Middleware')
    ->toHaveMethod('handle');
