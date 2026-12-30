<?php

declare(strict_types=1);

namespace App\Controller\Legal;

use App\Dto\Legal\LegalText;
use App\Service\Legal\LegalDocuments;
use Symfony\Component\Routing\Attribute\Route;

final class ShowCurrentTextController
{
    #[Route(
        '/api/v2/{locale}/legal/{code}',
        requirements: ['locale' => 'ru|en|vi', 'code' => 'terms|data'],
        methods: ['GET'],
    )]
    public function __invoke(string $locale, string $code, LegalDocuments $documents): LegalText
    {
        return $documents->show($locale, $code);
    }
}
