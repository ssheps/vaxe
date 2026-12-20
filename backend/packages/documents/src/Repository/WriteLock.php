<?php

declare(strict_types=1);

namespace Vaxe\Documents\Repository;

use Doctrine\DBAL\Connection;

/** Held until the transaction ends. Every writer takes it, because a tree invariant spans several rows. */
final class WriteLock
{
    public static function acquire(Connection $db): void
    {
        $db->executeStatement("SELECT pg_advisory_xact_lock(hashtext('vaxe_documents'))");
    }
}
