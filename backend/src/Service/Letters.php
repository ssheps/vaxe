<?php

declare(strict_types=1);

namespace App\Service;

use App\Service\Demo\DemoMode;
use Psr\Clock\ClockInterface;
use Symfony\Contracts\Translation\TranslatorInterface;

/**
 * Letters are saved together with what they tell about and leave later. There is no transport yet:
 * in the demo people read them on the site, elsewhere everything that needs a letter is refused.
 */
final readonly class Letters
{
    public function __construct(
        private LetterStore $store,
        private TranslatorInterface $translator,
        private DemoMode $demo,
        private ClockInterface $clock,
    ) {
    }

    public function enabled(): bool
    {
        return $this->demo->enabled();
    }

    /** @param array<string, string> $values */
    public function write(string $email, string $kind, string $locale, array $values, ?string $eventId = null): void
    {
        $this->store->add(
            $email,
            $kind,
            mb_substr($this->translator->trans($kind.'.subject', $values, 'letters', $locale), 0, 200),
            $this->translator->trans($kind.'.body', $values, 'letters', $locale),
            $eventId,
            $this->clock->now(),
        );
    }
}
