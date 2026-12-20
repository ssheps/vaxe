<?php

declare(strict_types=1);

namespace App\Controller;

use App\Dto\LocalizedNotes;
use App\Service\ListCityNotes;
use Symfony\Component\Routing\Attribute\Route;

final class LocalizedNotesController
{
    #[Route(
        '/api/v2/{locale}/cities/{city}/notes',
        requirements: ['locale' => 'ru|en|vi', 'city' => '[a-z0-9-]{1,80}'],
        methods: ['GET'],
    )]
    public function __invoke(string $city, string $locale, ListCityNotes $list): LocalizedNotes
    {
        return $list->localized($city, $locale);
    }
}
