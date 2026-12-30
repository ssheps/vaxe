<?php

declare(strict_types=1);

namespace App\Service\Legal;

use App\Dto\Account;
use App\Dto\Auth\Me;
use App\Dto\Legal\ConsentsInput;
use App\Service\Auth\ShowMe;

/** Answers with the person themselves, so the client learns at once what is open to them. */
final readonly class AcceptDocuments
{
    public function __construct(private Consents $consents, private ShowMe $show)
    {
    }

    public function __invoke(Account $account, ConsentsInput $input): Me
    {
        $this->consents->accept($account, $input);

        return ($this->show)($account);
    }
}
