<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\Dto\AdminCityConfig;
use App\Service\BrowseCityConfigs;
use Symfony\Component\Routing\Attribute\Route;

final class ShowCityConfigController
{
    #[Route('/api/admin/v1/cities/{city}/config', requirements: ['city' => '[a-z0-9-]{1,80}'], methods: ['GET'])]
    public function __invoke(string $city, BrowseCityConfigs $configs): AdminCityConfig
    {
        return $configs->show($city);
    }
}
