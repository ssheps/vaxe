<?php

declare(strict_types=1);

namespace App\Controller;

use App\Dto\CityNotes;
use App\Service\ListCityNotes;
use Symfony\Component\Routing\Attribute\Route;

final class CityNotesController
{
    #[Route('/api/v1/cities/{city}/notes', requirements: ['city' => '[a-z0-9-]{1,80}'], methods: ['GET'])]
    public function __invoke(string $city, ListCityNotes $list): CityNotes
    {
        return $list($city);
    }
}
