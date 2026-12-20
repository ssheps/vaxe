<?php

declare(strict_types=1);

namespace Vaxe\Documents\Http\Controller;

use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\Requirement\Requirement;
use Vaxe\Documents\Dto\DocumentDetails;
use Vaxe\Documents\Service\DocumentLibrary;

final class GetDocumentController
{
    #[Route('/documents/{id}', requirements: ['id' => Requirement::UUID], methods: ['GET'])]
    public function __invoke(string $id, DocumentLibrary $library): DocumentDetails
    {
        return $library->get($id);
    }
}
