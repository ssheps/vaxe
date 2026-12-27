<?php

declare(strict_types=1);

namespace App\Dto;

/** The signed-in person. Asking for it closes the action to guests. */
final readonly class Member
{
    public function __construct(public Account $account)
    {
    }
}
