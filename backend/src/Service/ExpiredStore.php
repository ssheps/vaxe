<?php

declare(strict_types=1);

namespace App\Service;

interface ExpiredStore
{
    /**
     * Removes what nobody can use any more.
     *
     * @return array<string, int> how many records of each kind are gone
     */
    public function remove(\DateTimeImmutable $now, \DateTimeImmutable $codesBefore): array;
}
