<?php

declare(strict_types=1);

namespace Vaxe\Documents\Http\Controller;

use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\Requirement\Requirement;
use Vaxe\Documents\Dto\DocumentDetails;
use Vaxe\Documents\Dto\VersionInput;
use Vaxe\Documents\Service\DocumentEditor;

final class RestoreDocumentController
{
    #[Route('/documents/{id}/restore', requirements: ['id' => Requirement::UUID], methods: ['POST'])]
    public function __invoke(
        string $id,
        #[MapRequestPayload(acceptFormat: 'json', serializationContext: ['allow_extra_attributes' => false])] VersionInput $input,
        DocumentEditor $editor,
    ): DocumentDetails {
        return $editor->restore($id, $input->version);
    }
}
