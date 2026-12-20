<?php

declare(strict_types=1);

namespace Vaxe\Documents\Http\Controller;

use Symfony\Component\Routing\Attribute\Route;
use Vaxe\Documents\Dto\TextPage;
use Vaxe\Documents\Service\DocumentText;

final class ShowTextController
{
    #[Route('/text/{address}', requirements: ['address' => '[a-z0-9-]{1,120}'], methods: ['GET'])]
    public function __invoke(string $address, DocumentText $text): TextPage
    {
        return $text->read($address);
    }
}
