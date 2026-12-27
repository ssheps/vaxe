<?php

declare(strict_types=1);

namespace App\Controller\Events;

use App\Dto\Events\EventPost;
use App\Dto\Viewer;
use App\Service\Events\ShowEvents;
use Symfony\Component\Routing\Attribute\Route;

final class ShowEventController
{
    /** @param 'ru'|'en'|'vi' $locale */
    #[Route(
        '/api/v2/{locale}/events/{id}',
        requirements: ['locale' => 'ru|en|vi', 'id' => '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}'],
        methods: ['GET'],
    )]
    public function __invoke(
        string $id,
        string $locale,
        Viewer $viewer,
        ShowEvents $show,
    ): EventPost {
        return $show->one($id, $locale, $viewer->id());
    }
}
