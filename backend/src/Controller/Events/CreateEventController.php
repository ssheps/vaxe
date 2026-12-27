<?php

declare(strict_types=1);

namespace App\Controller\Events;

use App\Dto\Events\EventInput;
use App\Dto\Events\EventPost;
use App\Dto\Member;
use App\Service\Events\CreateEvent;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;

final class CreateEventController
{
    /** @param 'ru'|'en'|'vi' $locale */
    #[Route(
        '/api/v2/{locale}/cities/{city}/events',
        requirements: ['locale' => 'ru|en|vi', 'city' => '[a-z0-9-]{1,80}'],
        methods: ['POST'],
    )]
    public function __invoke(
        string $city,
        string $locale,
        Member $member,
        #[MapRequestPayload(acceptFormat: 'json')] EventInput $input,
        CreateEvent $create,
    ): EventPost {
        return $create($member->account, $city, $locale, $input);
    }
}
