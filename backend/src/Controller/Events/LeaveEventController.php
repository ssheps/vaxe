<?php

declare(strict_types=1);

namespace App\Controller\Events;

use App\Dto\Events\EventPost;
use App\Dto\Member;
use App\Service\Events\Participation;
use Symfony\Component\Routing\Attribute\Route;

final class LeaveEventController
{
    /** @param 'ru'|'en'|'vi' $locale */
    #[Route(
        '/api/v2/{locale}/events/{id}/participation',
        requirements: ['locale' => 'ru|en|vi', 'id' => '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}'],
        methods: ['DELETE'],
    )]
    public function __invoke(
        string $id,
        string $locale,
        Member $member,
        Participation $people,
    ): EventPost {
        return $people->leave($member->account, $id, $locale);
    }
}
