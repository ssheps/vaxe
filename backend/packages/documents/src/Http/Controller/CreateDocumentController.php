<?php

declare(strict_types=1);

namespace Vaxe\Documents\Http\Controller;

use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Vaxe\Documents\Dto\DocumentDetails;
use Vaxe\Documents\Dto\DocumentInput;
use Vaxe\Documents\Service\DocumentEditor;

final class CreateDocumentController
{
    #[Route('/documents', methods: ['POST'])]
    public function __invoke(
        #[MapRequestPayload(acceptFormat: 'json', serializationContext: ['allow_extra_attributes' => false])] DocumentInput $input,
        DocumentEditor $editor,
    ): DocumentDetails {
        return $editor->create($input);
    }
}
