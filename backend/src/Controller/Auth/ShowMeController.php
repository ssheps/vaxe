<?php

declare(strict_types=1);

namespace App\Controller\Auth;

use App\Dto\Auth\Me;
use App\Dto\Viewer;
use App\Service\Auth\ShowMe;
use Symfony\Component\Routing\Attribute\Route;

final class ShowMeController
{
    #[Route(
        '/api/v2/me',
        methods: ['GET'],
    )]
    public function __invoke(
        Viewer $viewer,
        ShowMe $show,
    ): Me {
        return $show($viewer->account);
    }
}
