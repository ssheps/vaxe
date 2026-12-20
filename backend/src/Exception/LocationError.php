<?php

declare(strict_types=1);

namespace App\Exception;

final class LocationError extends \RuntimeException
{
    public function __construct(public readonly string $reason = 'invalid_location', public readonly int $status = 422)
    {
        parent::__construct($reason);
    }
}
