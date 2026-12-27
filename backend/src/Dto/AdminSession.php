<?php

declare(strict_types=1);

namespace App\Dto;

use Symfony\Component\Serializer\Attribute\Ignore;

/** The signed value goes to an HttpOnly cookie and never to the response body. */
final readonly class AdminSession implements ApiResult
{
    public function __construct(#[Ignore, \SensitiveParameter] public string $cookie, public int $expiresAt)
    {
    }
}
