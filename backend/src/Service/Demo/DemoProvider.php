<?php

declare(strict_types=1);

namespace App\Service\Demo;

use App\Dto\Auth\ExternalIdentity;
use App\Dto\Demo\DemoConsent;
use App\Dto\Demo\DemoPeople;
use App\Dto\Demo\DemoRedirect;
use App\Exception\RequestDenied;
use App\Service\Auth\IdentityProvider;
use App\Service\Auth\Secrets;
use Psr\Clock\ClockInterface;

/**
 * Plays Google and Apple. It has its own accounts and asks for no password.
 * Every browser gets its own people, so a phone and a private window sign in as somebody else.
 */
final readonly class DemoProvider implements IdentityProvider
{
    private const array NAMES_OF_PEOPLE = [
        'Аня' => 'anya', 'Минь' => 'minh', 'Оля' => 'olya', 'Тим' => 'tim', 'Лан' => 'lan', 'Саша' => 'sasha',
        'Марк' => 'mark', 'Вера' => 'vera', 'Хоа' => 'hoa', 'Лео' => 'leo', 'Ника' => 'nika', 'Дэн' => 'dan',
        'Мила' => 'mila', 'Кай' => 'kai', 'Юля' => 'yulia', 'Нам' => 'nam', 'Ева' => 'eva', 'Глеб' => 'gleb',
    ];
    private const int PEOPLE = 20;

    public function __construct(
        private DemoStore $store,
        private DemoMode $demo,
        private DemoMailbox $mailbox,
        private Secrets $secrets,
        private ClockInterface $clock,
    ) {
    }

    public function enabled(): bool
    {
        return $this->demo->enabled();
    }

    public function url(string $provider, string $state): string
    {
        return '/demo/'.$provider.'?'.http_build_query(['state' => $state]);
    }

    public function people(string $provider, #[\SensitiveParameter] ?string $device): DemoPeople
    {
        [$key, $cookies] = $this->mailbox->device($device);
        $hash = $this->secrets->hash($key);

        return new DemoPeople($this->store->identities($hash, $provider) ?: [$this->meet($hash, $provider)], $cookies);
    }

    public function consent(string $provider, DemoConsent $consent, #[\SensitiveParameter] ?string $device): DemoRedirect
    {
        if ($device === null) {
            throw new RequestDenied('sign_in_expired', 409);
        }
        $hash = $this->secrets->hash($device);
        $people = $this->store->identities($hash, $provider);
        if ($consent->account === null) {
            if (count($people) >= self::PEOPLE) {
                throw new RequestDenied('too_many_accounts', 429);
            }
            $person = $this->meet($hash, $provider);
        } else {
            $person = array_column($people, null, 'id')[$consent->account] ?? throw new RequestDenied('account_not_found', 404);
        }
        // Apple can hide the address behind its own one, always the same for this site.
        $email = $provider === 'apple' && $consent->hideEmail
            ? substr(hash('sha256', $person['id']), 0, 10).'@privaterelay.vaxe.test'
            : $person['email'];
        $this->store->claimMailbox($hash, $email);
        $code = $this->secrets->key();
        $this->store->grant($this->secrets->hash($code), $person['id'], $email, $this->clock->now()->modify('+5 minutes'));

        return new DemoRedirect('/auth/callback?'.http_build_query(['code' => $code, 'state' => $consent->state]));
    }

    public function exchange(string $provider, #[\SensitiveParameter] string $code): ?ExternalIdentity
    {
        $person = $this->enabled() ? $this->store->redeem($this->secrets->hash($code), $provider, $this->clock->now()) : null;

        return $person === null ? null : new ExternalIdentity($person['id'], $person['email'], $person['name']);
    }

    /** @return array{id: string, name: string, email: string} */
    private function meet(string $deviceHash, string $provider): array
    {
        $name = (string) array_rand(self::NAMES_OF_PEOPLE);
        $email = self::NAMES_OF_PEOPLE[$name].'.'.random_int(1000, 999999).'@'.($provider === 'google' ? 'gmail' : 'icloud').'.vaxe.test';

        return $this->store->addIdentity($deviceHash, $provider, $name, $email, $this->clock->now());
    }
}
