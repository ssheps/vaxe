<?php

declare(strict_types=1);

namespace App\Dto;

/** Whoever reads the page: a guest has no account. */
final readonly class Viewer
{
    public function __construct(public ?Account $account)
    {
    }

    public function id(): ?string
    {
        return $this->account?->id;
    }
}
