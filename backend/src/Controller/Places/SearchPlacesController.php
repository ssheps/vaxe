<?php

declare(strict_types=1);

namespace App\Controller\Places;

use App\Dto\Places\FoundPlaces;
use App\Dto\Places\PlaceQuery;
use App\Service\Places\FindPlaces;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;

/** POST keeps what a person types and where they point out of the access logs. */
final class SearchPlacesController
{
    /** @param 'ru'|'en'|'vi' $locale */
    #[Route(
        '/api/v2/{locale}/cities/{city}/places/search',
        requirements: ['locale' => 'ru|en|vi', 'city' => '[a-z0-9-]{1,80}'],
        methods: ['POST'],
    )]
    public function __invoke(
        string $city,
        string $locale,
        #[MapRequestPayload(acceptFormat: 'json')] PlaceQuery $input,
        FindPlaces $find,
    ): FoundPlaces {
        return $find($city, $input->text, $locale);
    }
}
