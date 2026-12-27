<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\Dto\AdminSession;
use App\Dto\AdminSessionInput;
use App\Service\OpenAdminSession;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;

/** The only controller here that AdminGuard leaves open. */
final class OpenSessionController
{
    #[Route('/api/admin/v1/session', methods: ['POST'])]
    public function __invoke(#[MapRequestPayload(acceptFormat: 'json')] AdminSessionInput $input, OpenAdminSession $open): AdminSession
    {
        return $open($input);
    }
}
