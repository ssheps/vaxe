<?php

declare(strict_types=1);

namespace App\Dto\Events;

use App\Dto\ApiResult;

final readonly class PhotoSaved implements ApiResult
{
    public function __construct(public string $id)
    {
    }
}
