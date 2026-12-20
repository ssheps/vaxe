<?php

declare(strict_types=1);

namespace Vaxe\Documents\Http\Controller;

use Symfony\Component\Routing\Attribute\Route;
use Vaxe\Documents\Dto\TagList;
use Vaxe\Documents\Service\DocumentLibrary;

final class ListTagsController
{
    #[Route('/tags', methods: ['GET'])]
    public function __invoke(DocumentLibrary $library): TagList
    {
        return $library->tags();
    }
}
