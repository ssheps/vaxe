<?php

declare(strict_types=1);

namespace App\Service\Legal;

use App\Dto\Account;
use App\Dto\Legal\ConsentsInput;
use App\Exception\RequestDenied;
use App\Service\Auth\AccountStore;
use App\Service\Letters;
use App\Service\UnitOfWork;
use Psr\Clock\ClockInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/** Until a person has accepted the current versions of all documents, they can only read. */
final readonly class Consents
{
    public function __construct(
        private LegalDocuments $documents,
        private ConsentStore $store,
        private AccountStore $accounts,
        private Letters $letters,
        private UnitOfWork $work,
        private ClockInterface $clock,
        #[Autowire(env: 'DEFAULT_URI')] private string $site,
    ) {
    }

    /** @return list<array{code: string, version: int}> */
    public function missing(string $accountId): array
    {
        return $this->without($this->documents->current() ?? [], $this->store->active($accountId));
    }

    /** @throws RequestDenied */
    public function check(Account $account): void
    {
        $current = $this->documents->current() ?? throw new RequestDenied('consent_unavailable', 503);
        if ($this->without($current, $this->store->active($account->id)) !== []) {
            throw new RequestDenied('consent_required', 409);
        }
    }

    /** @throws RequestDenied */
    public function accept(Account $account, ConsentsInput $input): void
    {
        $current = $this->documents->current() ?? throw new RequestDenied('consent_unavailable', 503);
        $given = array_map(static fn ($consent): array => ['code' => $consent->code, 'version' => $consent->version], $input->consents);
        if ($this->without($given, $current) !== []) {
            throw new RequestDenied('consent_outdated', 409);
        }
        $this->work->run(function () use ($account, $input, $given, $current): void {
            // Two tabs must not get two letters, and the cleaning must not take the account away.
            $this->accounts->lock($account->id);
            if ($this->accounts->find($account->id) === null) {
                throw new RequestDenied('sign_in_required', 401);
            }
            $before = $this->store->active($account->id);
            foreach ($given as $consent) {
                $this->store->add($account->id, $consent['code'], $consent['version'], $input->locale, $this->clock->now());
            }
            if ($this->without($current, [...$before, ...$given]) !== []) {
                return;
            }
            $this->accounts->keep($account->id);
            if (array_diff(LegalDocuments::CODES, array_column($before, 'code')) !== []) {
                $this->welcome($account, $input->locale, $current);
            }
        });
    }

    /** @param list<array{code: string, version: int}> $accepted */
    private function welcome(Account $account, string $locale, array $accepted): void
    {
        $links = [];
        foreach ($accepted as $document) {
            $links['{'.$document['code'].'}'] = rtrim($this->site, '/').'/legal/'.$document['code'].'/'.$document['version'];
        }
        $this->letters->write($account->email, 'welcome', $locale, $links);
    }

    /**
     * @param list<array{code: string, version: int}> $all
     * @param list<array{code: string, version: int}> $known
     *
     * @return list<array{code: string, version: int}>
     */
    private function without(array $all, array $known): array
    {
        return array_values(array_filter($all, static fn (array $one): bool => !in_array($one, $known, true)));
    }
}
