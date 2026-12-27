<?php

declare(strict_types=1);

namespace App\Service;

interface LetterStore
{
    public function add(string $email, string $kind, string $subject, string $body, ?string $eventId, \DateTimeImmutable $now): void;
}
