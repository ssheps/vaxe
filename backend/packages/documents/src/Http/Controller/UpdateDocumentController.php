<?php

declare(strict_types=1);

namespace Vaxe\Documents\Http\Controller;

use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\Requirement\Requirement;
use Vaxe\Documents\Dto\DocumentDetails;
use Vaxe\Documents\Dto\DocumentUpdate;
use Vaxe\Documents\Service\DocumentEditor;

final class UpdateDocumentController
{
    #[Route('/documents/{id}', requirements: ['id' => Requirement::UUID], methods: ['PUT'])]
    public function __invoke(
        string $id,
        #[MapRequestPayload(acceptFormat: 'json', serializationContext: ['allow_extra_attributes' => false])] DocumentUpdate $update,
        DocumentEditor $editor,
    ): DocumentDetails {
        return $editor->update($id, $update);
    }
}
