<?php

declare(strict_types=1);

namespace App\Dto;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class LocationQuery
{
    private function __construct(
        public string $source,
        #[Assert\Positive, Assert\LessThanOrEqual(2147483647)]
        public ?int $cityId = null,
        #[Assert\Range(min: -90, max: 90)]
        public ?float $latitude = null,
        #[Assert\Range(min: -180, max: 180)]
        public ?float $longitude = null,
        #[Assert\PositiveOrZero]
        public ?float $accuracyMeters = null,
        public ?\DateTimeImmutable $capturedAt = null,
    ) {
    }

    public static function manual(int $id): self
    {
        return new self('manual', $id);
    }

    public static function browser(float $lat, float $lon, float $accuracy, \DateTimeImmutable $time): self
    {
        return new self('browser', null, $lat, $lon, $accuracy, $time);
    }
}
