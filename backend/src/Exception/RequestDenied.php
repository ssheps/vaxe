<?php

declare(strict_types=1);

namespace App\Exception;

/** A refusal the client can explain: a stable code and an HTTP status. */
final class RequestDenied extends \RuntimeException
{
    public function __construct(public readonly string $reason, public readonly int $status)
    {
        parent::__construct($reason);
    }
}
