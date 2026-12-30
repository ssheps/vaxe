<?php

declare(strict_types=1);

namespace App\Dto\Legal;

use App\Dto\ApiResult;

final readonly class LegalText implements ApiResult
{
    public function __construct(
        public string $code,
        public int $version,
        public string $locale,
        public string $title,
        /** Markdown. */
        public string $body,
        /** The day it came into force, UTC. */
        public string $effectiveAt,
        /** Has not been approved: never shown in production. */
        public bool $draft,
    ) {
    }
}
