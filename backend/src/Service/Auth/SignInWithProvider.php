<?php

declare(strict_types=1);

namespace App\Service\Auth;

use App\Dto\Auth\ProviderRedirect;
use App\Dto\Auth\SignedIn;
use App\Exception\RequestDenied;
use App\Service\UnitOfWork;
use Psr\Clock\ClockInterface;

/** The round trip of OAuth: state goes out with the person and has to come back to the same browser. */
final readonly class SignInWithProvider
{
    private const int MINUTES = 15;

    public function __construct(
        private IdentityProvider $provider,
        private AccountStore $accounts,
        private Sessions $sessions,
        private Secrets $secrets,
        private UnitOfWork $work,
        private ClockInterface $clock,
    ) {
    }

    public function start(string $provider, string $returnTo): ProviderRedirect
    {
        if (!$this->provider->enabled()) {
            throw new RequestDenied('sign_in_unavailable', 503);
        }
        $state = $this->secrets->key();
        $expiresAt = $this->clock->now()->getTimestamp() + self::MINUTES * 60;

        return new ProviderRedirect(
            $this->provider->url($provider, $state),
            json_encode([$state, $provider, $returnTo], JSON_THROW_ON_ERROR),
            $expiresAt,
        );
    }

    public function finish(#[\SensitiveParameter] ?string $started, string $code, string $state, string $locale): SignedIn
    {
        $left = $started === null ? null : json_decode($started, true);
        if (!is_array($left) || count($left) !== 3 || array_filter($left, is_string(...)) !== $left || !hash_equals($left[0], $state)) {
            throw new RequestDenied('sign_in_expired', 409);
        }
        [, $provider, $returnTo] = $left;
        $identity = $this->provider->exchange($provider, $code) ?? throw new RequestDenied('sign_in_expired', 409);
        $account = $this->work->run(function () use ($provider, $identity, $locale) {
            $account = $this->accounts->byIdentity($provider, $identity->subject);
            if (!$account) {
                $account = $this->accounts->add($identity->email, $identity->name, $locale, $this->sessions->trialEnd());
                $this->accounts->link($account->id, $provider, $identity->subject);
            }
            if ($account->name === null && $identity->name !== null) {
                $this->accounts->rename($account->id, $identity->name);
            }

            return $this->accounts->find($account->id) ?? $account;
        });

        return $this->sessions->open($account, $returnTo);
    }
}
