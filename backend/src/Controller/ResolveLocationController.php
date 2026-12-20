<?php

declare(strict_types=1);

namespace App\Controller;

use App\Dto\LocationDecision;
use App\Dto\LocationQuery;
use App\Service\ResolveLocation;
use Symfony\Component\Routing\Attribute\Route;

final class ResolveLocationController
{
    #[Route('/api/v2/{locale}/locations/resolve', requirements: ['locale' => 'ru|en|vi'], methods: ['POST'])]
    public function __invoke(string $locale, LocationQuery $input, ResolveLocation $resolve): LocationDecision
    {
        return $resolve($input, $locale);
    }
}
