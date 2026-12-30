<?php

declare(strict_types=1);

namespace App\Controller\Events;

use App\Dto\Done;
use App\Dto\Entrant;
use App\Dto\Events\ReportInput;
use App\Service\Events\Discussion;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;

final class ReportEventController
{
    /** @param 'ru'|'en'|'vi' $locale */
    #[Route(
        '/api/v2/{locale}/events/{id}/reports',
        requirements: ['locale' => 'ru|en|vi', 'id' => '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}'],
        methods: ['POST'],
    )]
    public function __invoke(
        string $id,
        string $locale,
        Entrant $entrant,
        #[MapRequestPayload(acceptFormat: 'json')] ReportInput $input,
        Discussion $talk,
    ): Done {
        $talk->report($entrant->account, $id, $input->reason, $locale);

        return new Done();
    }
}
