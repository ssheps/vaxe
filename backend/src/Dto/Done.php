<?php

declare(strict_types=1);

namespace App\Dto;

final readonly class Done implements ApiResult
{
    public string $status;

    public function __construct()
    {
        $this->status = 'done';
    }
}
