<?php

declare(strict_types=1);

namespace Vaxe\Documents\Http\Controller;

use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\MapQueryString;
use Symfony\Component\Routing\Attribute\Route;
use Vaxe\Documents\Dto\DocumentList;
use Vaxe\Documents\Dto\DocumentQuery;
use Vaxe\Documents\Service\DocumentLibrary;

final class ListDocumentsController
{
    #[Route('/documents', methods: ['GET'])]
    public function __invoke(
        DocumentLibrary $library,
        #[MapQueryString(validationFailedStatusCode: Response::HTTP_UNPROCESSABLE_ENTITY)] DocumentQuery $query = new DocumentQuery(),
    ): DocumentList {
        return $library->list($query);
    }
}
