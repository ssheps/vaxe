<?php

declare(strict_types=1);

namespace Vaxe\Documents\Http\Controller;

use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\MapQueryString;
use Symfony\Component\Routing\Attribute\Route;
use Vaxe\Documents\Dto\TextPage;
use Vaxe\Documents\Dto\TextQuery;
use Vaxe\Documents\Service\DocumentText;

final class ShowOutlineController
{
    #[Route('/text', methods: ['GET'])]
    public function __invoke(
        DocumentText $text,
        #[MapQueryString(validationFailedStatusCode: Response::HTTP_UNPROCESSABLE_ENTITY)] TextQuery $query = new TextQuery(),
    ): TextPage {
        return $text->find($query->q);
    }
}
