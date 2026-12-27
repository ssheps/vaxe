<?php

declare(strict_types=1);

namespace App\Controller\Demo;

use App\Dto\Browser;
use App\Dto\Demo\DemoConsent;
use App\Dto\Demo\DemoRedirect;
use App\Service\Demo\DemoProvider;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;

final class ConsentController
{
    #[Route(
        '/api/demo/{provider}/consent',
        requirements: ['provider' => 'google|apple'],
        methods: ['POST'],
    )]
    public function __invoke(
        string $provider,
        #[MapRequestPayload(acceptFormat: 'json')] DemoConsent $input,
        Browser $browser,
        DemoProvider $demo,
    ): DemoRedirect {
        return $demo->consent($provider, $input, $browser->device);
    }
}
