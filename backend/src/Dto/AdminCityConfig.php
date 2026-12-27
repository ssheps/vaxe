<?php

declare(strict_types=1);

namespace App\Dto;

use App\Service\BuildCityConfig;

/** @phpstan-import-type Config from BuildCityConfig */
final readonly class AdminCityConfig implements ApiResult
{
    /**
     * @param int $month the current month in the city, it decides which templates are in season
     * @param Config|null $config
     */
    public function __construct(
        public string $slug,
        public string $name,
        public string $country,
        public ?string $timeZone,
        public bool $open,
        public int $version,
        public ?string $updatedAt,
        public int $month,
        public ?array $config,
    ) {
    }
}
