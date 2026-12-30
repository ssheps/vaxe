<?php

declare(strict_types=1);

namespace App\Controller\Legal;

use App\Dto\Legal\LegalText;
use App\Service\Legal\LegalDocuments;
use Symfony\Component\Routing\Attribute\Route;

final class ShowTextVersionController
{
    #[Route(
        '/api/v2/{locale}/legal/{code}/{version}',
        requirements: ['locale' => 'ru|en|vi', 'code' => 'terms|data', 'version' => '[1-9]\d{0,5}'],
        methods: ['GET'],
    )]
    public function __invoke(string $locale, string $code, int $version, LegalDocuments $documents): LegalText
    {
        return $documents->show($locale, $code, $version);
    }
}
