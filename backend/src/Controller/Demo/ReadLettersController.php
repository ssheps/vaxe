<?php

declare(strict_types=1);

namespace App\Controller\Demo;

use App\Dto\Browser;
use App\Dto\Demo\DemoLetters;
use App\Service\Demo\DemoMailbox;
use Symfony\Component\Routing\Attribute\Route;

final class ReadLettersController
{
    #[Route(
        '/api/demo/letters',
        methods: ['GET'],
    )]
    public function __invoke(
        Browser $browser,
        DemoMailbox $mailbox,
    ): DemoLetters {
        return $mailbox->read($browser->device);
    }
}
