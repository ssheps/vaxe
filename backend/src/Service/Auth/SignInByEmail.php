<?php

declare(strict_types=1);

namespace App\Service\Auth;

use App\Dto\Auth\CodeSent;
use App\Dto\Auth\SignedIn;
use App\Exception\RequestDenied;
use App\Service\Letters;
use App\Service\Demo\DemoMailbox;
use Psr\Clock\ClockInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

final readonly class SignInByEmail
{
    private const int LIFETIME_MINUTES = 10;
    private const int ATTEMPTS = 5;
    private const int CODES = 5;

    public function __construct(
        private SignInCodes $codes,
        private AccountStore $accounts,
        private Sessions $sessions,
        private Letters $letters,
        private DemoMailbox $mailbox,
        private ClockInterface $clock,
        #[\SensitiveParameter]
        #[Autowire('%kernel.secret%')]
        private string $secret,
    ) {
    }

    public function send(string $email, string $locale, ?string $device): CodeSent
    {
        if (!$this->letters->enabled()) {
            throw new RequestDenied('sign_in_unavailable', 503);
        }
        $now = $this->clock->now();
        if ($this->codes->sentSince($email, $now->modify('-'.self::LIFETIME_MINUTES.' minutes')) >= self::CODES) {
            throw new RequestDenied('too_many_codes', 429);
        }
        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $this->codes->add($email, $this->hash($email, $code), $now, $now->modify('+'.self::LIFETIME_MINUTES.' minutes'));
        $this->letters->write($email, 'code', $locale, ['{code}' => $code]);

        return new CodeSent($this->mailbox->claim($device, $email));
    }

    public function confirm(string $email, #[\SensitiveParameter] string $code, string $locale): SignedIn
    {
        $hash = $this->codes->attempt($email, self::ATTEMPTS, $this->clock->now());
        if ($hash === null) {
            throw new RequestDenied('code_expired', 409);
        }
        if (!hash_equals($hash, $this->hash($email, $code))) {
            throw new RequestDenied('code_wrong', 422);
        }
        $this->codes->forget($email);

        return $this->sessions->open($this->accounts->byEmail($email) ?? $this->accounts->add($email, null, $locale, $this->sessions->trialEnd()));
    }

    /** Six digits are easy to guess from a plain hash. */
    private function hash(string $email, #[\SensitiveParameter] string $code): string
    {
        return hash_hmac('sha256', $email.':'.$code, $this->secret);
    }
}
