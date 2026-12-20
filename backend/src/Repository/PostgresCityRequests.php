<?php

declare(strict_types=1);

namespace App\Repository;

use App\Service\CityRequests;
use Doctrine\DBAL\Connection;

final readonly class PostgresCityRequests implements CityRequests
{
    public function __construct(private Connection $db)
    {
    }

    public function add(string $citySlug, string $email, string $locale): ?int
    {
        $id = $this->db->fetchOne(<<<'SQL'
            SELECT l.id FROM localities l JOIN countries c ON c.code=l.country_code
            WHERE l.slug=? AND l.is_listed AND l.is_supported AND c.is_supported
            SQL, [$citySlug]);
        if ($id === false) {
            return null;
        }
        $this->db->executeStatement(
            'INSERT INTO city_requests(locality_id,email,locale) VALUES(?,?,?) ON CONFLICT (locality_id,email) DO NOTHING',
            [$id, $email, $locale],
        );

        return (int) $id;
    }

    public function isPrepared(int $cityId): bool
    {
        return $this->db->fetchOne('SELECT 1 FROM city_preparations WHERE locality_id=?', [$cityId]) !== false;
    }

    public function markPrepared(int $cityId, string $batchId): void
    {
        $this->db->executeStatement(
            'INSERT INTO city_preparations(locality_id,batch_id) VALUES(?,?) ON CONFLICT (locality_id) DO NOTHING',
            [$cityId, $batchId],
        );
    }
}
