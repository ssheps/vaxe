<?php

declare(strict_types=1);

namespace App\Dto;

/**
 * A person who has signed in and accepted the current documents. Asking for it closes the action to everybody else.
 * What must work without consents asks for Entrant.
 */
final readonly class Member
{
    public function __construct(public Account $account)
    {
    }
}
