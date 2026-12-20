<?php

declare(strict_types=1);

namespace App\Dto;

final readonly class Health implements ApiResult
{
    public function __construct(public string $status)
    {
    }
}
