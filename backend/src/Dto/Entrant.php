<?php

declare(strict_types=1);

namespace App\Dto;

/** A person who has signed in, maybe without having accepted the documents yet. */
final readonly class Entrant
{
    public function __construct(public Account $account)
    {
    }
}
