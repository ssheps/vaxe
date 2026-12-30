<?php

declare(strict_types=1);

namespace App\Tests\Fixtures;

use App\Dto\Legal\LegalText;
use App\Repository\PostgresLegal;
use App\Service\Legal\LegalDocuments;
use Doctrine\DBAL\Connection;

final class LegalStubs
{
    public static function publish(Connection $db, int $version = 1, string $day = '2026-12-01T00:00:00Z', bool $draft = true): void
    {
        foreach (LegalDocuments::CODES as $code) {
            foreach (['ru', 'en', 'vi'] as $locale) {
                (new PostgresLegal($db))->add(new LegalText($code, $version, $locale, $code.' '.$version.' '.$locale, 'Text of '.$code, $day, $draft));
            }
        }
    }
}
