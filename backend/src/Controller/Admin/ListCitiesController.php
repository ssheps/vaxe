<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\Dto\AdminCities;
use App\Service\BrowseCityConfigs;
use Symfony\Component\Routing\Attribute\Route;

final class ListCitiesController
{
    #[Route('/api/admin/v1/cities', methods: ['GET'])]
    public function __invoke(BrowseCityConfigs $configs): AdminCities
    {
        return $configs->list();
    }
}
