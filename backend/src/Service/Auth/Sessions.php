<?php

declare(strict_types=1);

namespace App\Service\Auth;

use App\Dto\Account;
use App\Dto\Auth\SignedIn;
use Psr\Clock\ClockInterface;

final readonly class Sessions
{
    private const string LIFETIME = '+30 days';
    private const string TRIAL = '+1 day';

    public function __construct(private AccountStore $accounts, private Secrets $secrets, private ClockInterface $clock)
    {
    }

    public function open(Account $account, ?string $returnTo = null): SignedIn
    {
        $token = $this->secrets->key();
        $expiresAt = $this->clock->now()->modify(self::LIFETIME);
        $this->accounts->openSession($this->secrets->hash($token), $account->id, $expiresAt);

        return new SignedIn($token, $expiresAt->getTimestamp(), $account, $returnTo);
    }

    /** An account without consents is not kept longer than this. */
    public function trialEnd(): \DateTimeImmutable
    {
        return $this->clock->now()->modify(self::TRIAL);
    }

    public function accountOf(#[\SensitiveParameter] ?string $token): ?Account
    {
        return $token === null ? null : $this->accounts->bySession($this->secrets->hash($token), $this->clock->now());
    }

    public function close(#[\SensitiveParameter] ?string $token): void
    {
        if ($token !== null) {
            $this->accounts->closeSession($this->secrets->hash($token));
        }
    }
}
