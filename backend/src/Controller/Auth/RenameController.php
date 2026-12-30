<?php

declare(strict_types=1);

namespace App\Controller\Auth;

use App\Dto\Auth\Me;
use App\Dto\Auth\NameInput;
use App\Dto\Entrant;
use App\Service\Auth\ShowMe;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;

final class RenameController
{
    #[Route(
        '/api/v2/me',
        methods: ['PATCH'],
    )]
    public function __invoke(
        Entrant $entrant,
        #[MapRequestPayload(acceptFormat: 'json')] NameInput $input,
        ShowMe $me,
    ): Me {
        return $me->rename($entrant->account, $input->name);
    }
}
