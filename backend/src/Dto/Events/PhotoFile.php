<?php

declare(strict_types=1);

namespace App\Dto\Events;

use App\Dto\ApiResult;

/** Goes out as an image, not as JSON. */
final readonly class PhotoFile implements ApiResult
{
    public function __construct(public string $bytes, public bool $shared)
    {
    }
}
