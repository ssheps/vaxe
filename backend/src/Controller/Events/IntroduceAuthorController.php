<?php

declare(strict_types=1);

namespace App\Controller\Events;

use App\Dto\Events\EventPost;
use App\Dto\Events\HowInput;
use App\Dto\Member;
use App\Service\Events\IntroduceAuthor;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;

final class IntroduceAuthorController
{
    /** @param 'ru'|'en'|'vi' $locale */
    #[Route(
        '/api/v2/{locale}/events/{id}/how',
        requirements: ['locale' => 'ru|en|vi', 'id' => '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}'],
        methods: ['PUT'],
    )]
    public function __invoke(
        string $id,
        string $locale,
        Member $member,
        #[MapRequestPayload(acceptFormat: 'json')] HowInput $input,
        IntroduceAuthor $introduce,
    ): EventPost {
        return $introduce($member->account, $id, $input, $locale);
    }
}
