<?php

declare(strict_types=1);

namespace App\Controller\Events;

use App\Dto\Events\PhotoSaved;
use App\Dto\Events\PhotoUpload;
use App\Dto\Member;
use App\Service\Events\Photos;
use Symfony\Component\Routing\Attribute\Route;

final class UploadPhotoController
{
    #[Route(
        '/api/v2/photos',
        methods: ['POST'],
    )]
    public function __invoke(
        Member $member,
        PhotoUpload $upload,
        Photos $photos,
    ): PhotoSaved {
        return $photos->save($member->account, $upload);
    }
}
