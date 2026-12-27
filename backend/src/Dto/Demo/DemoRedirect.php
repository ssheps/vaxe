<?php

declare(strict_types=1);

namespace App\Dto\Demo;

use App\Dto\ApiResult;

final readonly class DemoRedirect implements ApiResult
{
    public function __construct(public string $url)
    {
    }
}
