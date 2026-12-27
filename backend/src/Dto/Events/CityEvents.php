<?php

declare(strict_types=1);

namespace App\Dto\Events;

use App\Dto\ApiResult;

final readonly class CityEvents implements ApiResult
{
    /**
     * @param list<EventCard> $events nearest first
     * @param list<EventCard> $yours have started and still need the viewer
     */
    public function __construct(public array $events, public array $yours)
    {
    }
}
