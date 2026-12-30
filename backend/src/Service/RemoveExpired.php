<?php

declare(strict_types=1);

namespace App\Service;

use Psr\Clock\ClockInterface;

final readonly class RemoveExpired
{
    /** Codes live for minutes, but limits count the recent ones. Letters with codes go together with them. */
    private const string CODES = '-1 day';

    public function __construct(private ExpiredStore $store, private ClockInterface $clock)
    {
    }

    /** @return array<string, int> */
    public function __invoke(): array
    {
        $now = $this->clock->now();

        return $this->store->remove($now, $now->modify(self::CODES));
    }
}
