<?php

declare(strict_types=1);

namespace App\Controller;

use App\Dto\SupportedLocations;
use App\Service\ListSupportedLocations;
use Symfony\Component\Routing\Attribute\Route;

final class SupportedLocationsController
{
    #[Route('/api/v2/{locale}/locations/supported', requirements: ['locale' => 'ru|en|vi'], methods: ['GET'])]
    public function __invoke(string $locale, ListSupportedLocations $list): SupportedLocations
    {
        return $list($locale);
    }
}
