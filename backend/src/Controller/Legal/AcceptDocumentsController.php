<?php

declare(strict_types=1);

namespace App\Controller\Legal;

use App\Dto\Auth\Me;
use App\Dto\Entrant;
use App\Dto\Legal\ConsentsInput;
use App\Service\Legal\AcceptDocuments;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;

final class AcceptDocumentsController
{
    #[Route(
        '/api/v2/me/consents',
        methods: ['PUT'],
    )]
    public function __invoke(
        Entrant $entrant,
        #[MapRequestPayload(acceptFormat: 'json')] ConsentsInput $input,
        AcceptDocuments $accept,
    ): Me {
        return $accept($entrant->account, $input);
    }
}
