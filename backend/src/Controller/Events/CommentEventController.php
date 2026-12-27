<?php

declare(strict_types=1);

namespace App\Controller\Events;

use App\Dto\Events\CommentInput;
use App\Dto\Events\EventPost;
use App\Dto\Member;
use App\Service\Events\Discussion;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;

final class CommentEventController
{
    /** @param 'ru'|'en'|'vi' $locale */
    #[Route(
        '/api/v2/{locale}/events/{id}/comments',
        requirements: ['locale' => 'ru|en|vi', 'id' => '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}'],
        methods: ['POST'],
    )]
    public function __invoke(
        string $id,
        string $locale,
        Member $member,
        #[MapRequestPayload(acceptFormat: 'json')] CommentInput $input,
        Discussion $talk,
    ): EventPost {
        return $talk->comment($member->account, $id, $input->text, $locale);
    }
}
