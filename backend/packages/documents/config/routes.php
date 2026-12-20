<?php

declare(strict_types=1);

use Symfony\Component\Routing\Loader\Configurator\RoutingConfigurator;

// The flag switches on the access check. Do not import the controllers without it.
return static function (RoutingConfigurator $routes): void {
    $routes->import('../src/Http/Controller/', 'attribute')->defaults(['_vaxe_documents' => true]);
};
