<?php

declare(strict_types=1);

namespace App\Controller\Demo;

use App\Dto\Done;
use App\Dto\Member;
use App\Service\Demo\RewindEvent;
use Symfony\Component\Routing\Attribute\Route;

final class RewindEventController
{
    #[Route(
        '/api/demo/events/{id}/rewind',
        requirements: ['id' => '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}'],
        methods: ['POST'],
    )]
    public function __invoke(
        string $id,
        Member $member,
        RewindEvent $rewind,
    ): Done {
        return $rewind($member->account, $id);
    }
}
