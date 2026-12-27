<?php

declare(strict_types=1);

namespace App\Repository;

use App\Service\UnitOfWork;
use Doctrine\DBAL\Connection;

final readonly class PostgresUnitOfWork implements UnitOfWork
{
    public function __construct(private Connection $db)
    {
    }

    public function run(\Closure $work): mixed
    {
        return $this->db->transactional(static fn (): mixed => $work());
    }
}
