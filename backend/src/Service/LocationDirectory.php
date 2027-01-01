<?php

declare(strict_types=1);

namespace App\Service;

use App\Dto\LocationMatch;
use App\Dto\LocationQuery;

interface LocationDirectory
{
    /** More visible cities than this are a mistake of the operator. */
    public const int LIMIT = 500;

    /** @return list<LocationMatch> Without a query one more than the limit, so that the excess is seen. */
    public function visible(string $locale, ?LocationQuery $query = null): array;

    /** @return list<int> The visible cities closest to the measured point, the closest first. */
    public function nearest(LocationQuery $query, int $count): array;
}
