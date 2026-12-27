<?php

declare(strict_types=1);

namespace App\Dto\Places;

use App\Dto\ApiResult;

final readonly class PointName implements ApiResult
{
    /** @param bool $exact false when only the street next to the point is known */
    public function __construct(public ?string $name, public bool $exact)
    {
    }
}
