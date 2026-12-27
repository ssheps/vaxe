<?php

declare(strict_types=1);

namespace App\Controller\Demo;

use App\Dto\Browser;
use App\Dto\Demo\DemoPeople;
use App\Service\Demo\DemoProvider;
use Symfony\Component\Routing\Attribute\Route;

final class ListPeopleController
{
    #[Route(
        '/api/demo/{provider}/accounts',
        requirements: ['provider' => 'google|apple'],
        methods: ['GET'],
    )]
    public function __invoke(
        string $provider,
        Browser $browser,
        DemoProvider $demo,
    ): DemoPeople {
        return $demo->people($provider, $browser->device);
    }
}
