<?php

declare(strict_types=1);

namespace App\Service\Legal;

use App\Dto\Legal\LegalText;

interface LegalStore
{
    /** @return array<string, int> the newest version in force by the code of the document */
    public function current(\DateTimeImmutable $now, bool $withDrafts): array;

    public function find(string $code, int $version, string $locale): ?LegalText;

    /** False when this version is already there: it stays as it was. */
    public function add(LegalText $text): bool;
}
