<?php

declare(strict_types=1);

namespace App\Controller\Auth;

use App\Dto\Auth\SignedOut;
use App\Dto\Browser;
use App\Service\Auth\Sessions;
use Symfony\Component\Routing\Attribute\Route;

final class SignOutController
{
    #[Route(
        '/api/v2/session',
        methods: ['DELETE'],
    )]
    public function __invoke(
        Browser $browser,
        Sessions $sessions,
    ): SignedOut {
        $sessions->close($browser->session);

        return new SignedOut();
    }
}
