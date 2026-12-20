<?php

declare(strict_types=1);

namespace App\Dto;

final readonly class Sun
{
    /** @param 'normal'|'polar_day'|'polar_night' $status */
    public function __construct(
        public string $date,
        public string $status,
        public ?string $sunrise,
        public ?string $sunset,
        public ?string $dawn = null,
        public ?string $dusk = null,
    ) {
    }
}
