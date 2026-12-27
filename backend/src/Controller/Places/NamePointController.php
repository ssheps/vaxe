<?php

declare(strict_types=1);

namespace App\Controller\Places;

use App\Dto\Places\PointName;
use App\Dto\Places\PointQuery;
use App\Service\Places\NamePoint;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;

/** POST keeps what a person types and where they point out of the access logs. */
final class NamePointController
{
    /** @param 'ru'|'en'|'vi' $locale */
    #[Route(
        '/api/v2/{locale}/cities/{city}/places/name',
        requirements: ['locale' => 'ru|en|vi', 'city' => '[a-z0-9-]{1,80}'],
        methods: ['POST'],
    )]
    public function __invoke(
        string $city,
        string $locale,
        #[MapRequestPayload(acceptFormat: 'json')] PointQuery $input,
        NamePoint $name,
    ): PointName {
        return $name($city, $input->lat, $input->lng, $locale);
    }
}
