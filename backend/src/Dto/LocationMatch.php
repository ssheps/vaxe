<?php

declare(strict_types=1);

namespace App\Dto;

final readonly class LocationMatch
{
    public function __construct(
        public int $id,
        public string $slug,
        public string $name,
        public string $timeZone,
        public string $countryCode,
        public string $countryName,
        public bool $autoDetect,
        public string $template,
        public ?string $asset,
        public bool $ambiguous,
        public ?float $latitude = null,
        public ?float $longitude = null,
    ) {
    }
}
