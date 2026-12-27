<?php

declare(strict_types=1);

namespace App\Dto\Events;

final readonly class EventCard
{
    public function __construct(
        public string $id,
        public string $kind,
        public string $title,
        /** The date and time of the city, not of the reader. */
        public string $date,
        public string $time,
        /** @var 'upcoming'|'running'|'past' */
        public string $phase,
        /** @var 'review'|'published'|'rejected'|'cancelled' */
        public string $status,
        /** A rough part of the city. The exact place opens to those who join. */
        public string $area,
        public string $picture,
        public ?string $photo,
        public int $going,
        public int $comments,
        public int $likes,
        public bool $approve,
        public bool $mine,
        /** @var 'going'|'asked'|'declined'|null */
        public ?string $joined,
        public bool $liked,
    ) {
    }
}
