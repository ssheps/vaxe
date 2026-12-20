<?php

declare(strict_types=1);

namespace App\Dto;

final readonly class ApiError implements ApiResult
{
    public function __construct(public string $code)
    {
    }
}
