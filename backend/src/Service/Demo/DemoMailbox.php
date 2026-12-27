<?php

declare(strict_types=1);

namespace App\Service\Demo;

use App\Dto\Browser;
use App\Dto\CookieChange;
use App\Dto\Demo\DemoLetters;
use App\Service\Auth\Secrets;
use Psr\Clock\ClockInterface;

/** Letters are visible to the browser that has entered the address, and to no other. */
final readonly class DemoMailbox
{
    public function __construct(private DemoStore $store, private DemoMode $demo, private Secrets $secrets, private ClockInterface $clock)
    {
    }

    /** @return list<CookieChange> the mark of a browser that did not have one */
    public function claim(#[\SensitiveParameter] ?string $device, string $email): array
    {
        if (!$this->demo->enabled()) {
            return [];
        }
        [$key, $cookies] = $this->device($device);
        $this->store->claimMailbox($this->secrets->hash($key), $email);

        return $cookies;
    }

    /** @return array{string, list<CookieChange>} */
    public function device(#[\SensitiveParameter] ?string $device): array
    {
        if ($device !== null) {
            return [$device, []];
        }
        $key = $this->secrets->key();

        return [$key, [new CookieChange(Browser::DEVICE, $key, $this->clock->now()->getTimestamp() + 365 * 86400)]];
    }

    public function read(#[\SensitiveParameter] ?string $device): DemoLetters
    {
        return new DemoLetters($device === null ? [] : $this->store->letters($this->secrets->hash($device)));
    }
}
