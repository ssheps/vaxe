<?php

declare(strict_types=1);

namespace App\Dto;

final readonly class AdminCities implements ApiResult
{
    /** @param list<array{slug: string, name: string, open: bool, version: int}> $items */
    public function __construct(public array $items)
    {
    }
}
