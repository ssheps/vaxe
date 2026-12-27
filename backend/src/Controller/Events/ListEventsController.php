<?php

declare(strict_types=1);

namespace App\Controller\Events;

use App\Dto\Events\CityEvents;
use App\Dto\Viewer;
use App\Service\Events\ShowEvents;
use Symfony\Component\Routing\Attribute\Route;

final class ListEventsController
{
    /** @param 'ru'|'en'|'vi' $locale */
    #[Route(
        '/api/v2/{locale}/cities/{city}/events',
        requirements: ['locale' => 'ru|en|vi', 'city' => '[a-z0-9-]{1,80}'],
        methods: ['GET'],
    )]
    public function __invoke(
        string $city,
        string $locale,
        Viewer $viewer,
        ShowEvents $show,
    ): CityEvents {
        return $show->city($city, $locale, $viewer->id());
    }
}
