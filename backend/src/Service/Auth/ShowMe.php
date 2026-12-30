<?php

declare(strict_types=1);

namespace App\Service\Auth;

use App\Dto\Account;
use App\Dto\Auth\Me;
use App\Exception\RequestDenied;
use App\Service\Demo\DemoMode;
use App\Service\Events\Newcomers;
use App\Service\Legal\Consents;
use App\Service\Letters;
use App\Service\Moderation\KindText;

final readonly class ShowMe
{
    public function __construct(
        private IdentityProvider $provider,
        private Letters $letters,
        private DemoMode $demo,
        private Newcomers $newcomers,
        private AccountStore $accounts,
        private KindText $kind,
        private Consents $consents,
    ) {
    }

    public function __invoke(?Account $account): Me
    {
        return new Me(
            $account === null ? null : [
                'name' => $account->name,
                'email' => $account->email,
                'experienced' => $this->newcomers->isExperienced($account->id),
                'busyWith' => $this->newcomers->busyWith($account->id),
            ],
            $account === null ? [] : $this->consents->missing($account->id),
            [...($this->provider->enabled() ? IdentityProvider::NAMES : []), ...($this->letters->enabled() ? ['email'] : [])],
            $this->demo->enabled(),
        );
    }

    public function rename(Account $account, string $name): Me
    {
        if (!$this->kind->accepts($name)) {
            throw new RequestDenied('name_unkind', 422);
        }
        $this->accounts->rename($account->id, $name);

        return $this(new Account($account->id, $name, $account->email, $account->locale));
    }
}
