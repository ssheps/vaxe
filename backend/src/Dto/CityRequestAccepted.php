<?php

declare(strict_types=1);

namespace App\Dto;

/** The same answer for a new and a repeated address, so it never reveals who has already asked. */
final readonly class CityRequestAccepted implements ApiResult
{
    public function __construct(public string $status = 'accepted')
    {
    }
}
