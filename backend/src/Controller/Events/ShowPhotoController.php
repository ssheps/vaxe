<?php

declare(strict_types=1);

namespace App\Controller\Events;

use App\Dto\Events\PhotoFile;
use App\Dto\Viewer;
use App\Service\Events\Photos;
use Symfony\Component\Routing\Attribute\Route;

final class ShowPhotoController
{
    #[Route(
        '/api/v2/photos/{id}',
        requirements: ['id' => '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}'],
        methods: ['GET'],
    )]
    public function __invoke(
        string $id,
        Viewer $viewer,
        Photos $photos,
    ): PhotoFile {
        return $photos->show($id, $viewer->id());
    }
}
