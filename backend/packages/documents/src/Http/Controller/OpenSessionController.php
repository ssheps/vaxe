<?php

declare(strict_types=1);

namespace Vaxe\Documents\Http\Controller;

use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\HttpKernel\Exception\UnauthorizedHttpException;
use Symfony\Component\Routing\Attribute\Route;
use Vaxe\Documents\Dto\Session;
use Vaxe\Documents\Dto\SessionInput;
use Vaxe\Documents\Service\DocumentAccess;

final class OpenSessionController
{
    #[Route('/session', defaults: ['_vaxe_documents_public' => true], methods: ['POST'])]
    public function __invoke(
        #[MapRequestPayload(acceptFormat: 'json', serializationContext: ['allow_extra_attributes' => false])] SessionInput $input,
        DocumentAccess $access,
    ): Session {
        return $access->open($input->token) ?? throw new UnauthorizedHttpException('Bearer');
    }
}
