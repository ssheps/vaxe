<?php

declare(strict_types=1);

namespace App\Controller;

use App\Dto\CityConfig;
use App\Service\ShowCityConfig;
use Symfony\Component\Routing\Attribute\Route;

final class CityConfigController
{
    /** @param 'ru'|'en'|'vi' $locale */
    #[Route(
        '/api/v2/{locale}/cities/{city}/config',
        requirements: ['locale' => 'ru|en|vi', 'city' => '[a-z0-9-]{1,80}'],
        methods: ['GET'],
    )]
    public function __invoke(string $city, string $locale, ShowCityConfig $show): CityConfig
    {
        return $show($city, $locale);
    }
}
