<?php

declare(strict_types=1);

namespace App\Dto\Events;

/** The raw body of the request, already checked for size. */
final readonly class PhotoUpload
{
    public function __construct(public string $bytes)
    {
    }
}
