<?php

declare(strict_types=1);

namespace Vaxe\Documents\Http\Controller;

use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\Requirement\Requirement;
use Vaxe\Documents\Dto\RevisionDetails;
use Vaxe\Documents\Service\DocumentLibrary;

final class GetRevisionController
{
    #[Route('/documents/{id}/revisions/{version}', requirements: ['id' => Requirement::UUID, 'version' => '[1-9]\d{0,8}'], methods: ['GET'])]
    public function __invoke(string $id, int $version, DocumentLibrary $library): RevisionDetails
    {
        return $library->revision($id, $version);
    }
}
