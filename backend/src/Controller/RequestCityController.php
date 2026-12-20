<?php

declare(strict_types=1);

namespace App\Controller;

use App\Dto\CityRequestAccepted;
use App\Dto\CityRequestInput;
use App\Service\RequestCity;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;

final class RequestCityController
{
    #[Route(
        '/api/v2/{locale}/cities/{city}/requests',
        requirements: ['locale' => 'ru|en|vi', 'city' => '[a-z0-9-]{1,80}'],
        methods: ['POST'],
    )]
    public function __invoke(
        string $city,
        string $locale,
        #[MapRequestPayload(acceptFormat: 'json')] CityRequestInput $input,
        RequestCity $request,
    ): CityRequestAccepted {
        return $request($city, $locale, $input);
    }
}
