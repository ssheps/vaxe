<?php

declare(strict_types=1);

namespace App\Dto\Demo;

use App\Dto\ApiResult;

final readonly class DemoLetters implements ApiResult
{
    /** @param list<array{id: string, email: string, kind: string, subject: string, body: string, eventId: string|null, at: string}> $letters */
    public function __construct(public array $letters)
    {
    }
}
