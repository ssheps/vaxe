<?php

declare(strict_types=1);

namespace App\Service;

use App\Dto\LocationMatch;
use App\Dto\LocationQuery;

interface LocationDirectory
{
    /** @return list<LocationMatch> */
    public function visible(string $locale, ?LocationQuery $query = null): array;
}
