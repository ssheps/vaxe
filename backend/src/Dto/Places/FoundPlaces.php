<?php

declare(strict_types=1);

namespace App\Dto\Places;

use App\Dto\ApiResult;

final readonly class FoundPlaces implements ApiResult
{
    /** @param list<array{kind: string, name: string, detail: string|null, lat: float, lng: float, exact: bool}> $items */
    public function __construct(public array $items)
    {
    }
}
