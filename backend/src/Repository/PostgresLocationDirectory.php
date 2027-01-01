<?php

declare(strict_types=1);

namespace App\Repository;

use App\Dto\LocationMatch;
use App\Dto\LocationQuery;
use App\Exception\LocationError;
use App\Service\LocationDirectory;
use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Exception;
use Doctrine\DBAL\ParameterType;

final readonly class PostgresLocationDirectory implements LocationDirectory
{
    public function __construct(private Connection $connection)
    {
    }

    public function visible(string $locale, ?LocationQuery $query = null): array
    {
        $field = $locale === 'ru' ? 'name_ru' : 'name_en';
        $args = [];
        $join = $where = '';
        $uncertain = 'false';
        if ($query?->cityId !== null) {
            $where = 'AND l.id=:id';
            $args = ['id' => $query->cityId];
        } elseif ($query !== null) {
            $args = ['x' => $query->longitude, 'y' => $query->latitude, 'meters' => $query->accuracyMeters];
            $join = 'CROSS JOIN (SELECT ST_SetSRID(ST_MakePoint(:x,:y),4326) AS point, CAST(:meters AS float8) AS radius) q';
            $where = 'AND ST_Covers(a.shape, q.point)';
            $uncertain = <<<'SQL'
                ST_DWithin(ST_Boundary(a.shape)::geography, q.point::geography, q.radius)
                OR EXISTS (
                    SELECT 1 FROM locality_areas alt
                    JOIN localities other ON other.id=alt.locality_id
                    JOIN countries parent ON parent.code=other.country_code
                    WHERE alt.active AND other.is_listed AND other.is_supported AND parent.is_supported
                        AND other.id<>l.id AND ST_DWithin(alt.shape::geography, q.point::geography, q.radius)
                )
                SQL;
        }
        $limit = $query ? 2 : self::LIMIT + 1;
        $point = $query ? ', ST_Y(p.point) AS latitude, ST_X(p.point) AS longitude' : '';
        $inside = $query ? 'LEFT JOIN LATERAL (SELECT ST_PointOnSurface(a.shape) AS point) p ON true' : '';
        $sql = <<<SQL
            SELECT l.id, l.slug, l.$field AS city, l.time_zone, c.code, c.$field AS country,
                l.cover_template, l.cover_hash, a.active, ($uncertain) AS ambiguous$point
            FROM localities l JOIN countries c ON c.code=l.country_code
            LEFT JOIN locality_areas a ON a.locality_id=l.id AND a.active
            $inside
            $join
            WHERE l.is_supported AND c.is_supported AND l.is_listed $where
            ORDER BY c.code, l.slug, l.id LIMIT $limit
            SQL;
        try {
            $rows = $this->connection->fetchAllAssociative($sql, $args);
        } catch (Exception) {
            throw new LocationError('location_unavailable', 503);
        }
        $result = [];
        foreach ($rows as $row) {
            $asset = $row['cover_hash'] ? '/media/city-views/'.$row['cover_hash'].'.webp' : null;
            $result[] = new LocationMatch(
                $row['id'], $row['slug'], $row['city'], $row['time_zone'], $row['code'], $row['country'],
                (bool) $row['active'], $row['cover_template'], $asset, (bool) $row['ambiguous'],
                isset($row['latitude']) ? (float) $row['latitude'] : null,
                isset($row['longitude']) ? (float) $row['longitude'] : null,
            );
        }

        return $result;
    }

    public function nearest(LocationQuery $query, int $count): array
    {
        $sql = <<<'SQL'
            SELECT l.id
            FROM locality_areas a
            JOIN localities l ON l.id=a.locality_id
            JOIN countries c ON c.code=l.country_code
            WHERE a.active AND l.is_supported AND c.is_supported AND l.is_listed
            ORDER BY a.shape::geography <-> ST_SetSRID(ST_MakePoint(:x,:y),4326)::geography, l.id
            LIMIT :count
            SQL;
        try {
            $ids = $this->connection->fetchFirstColumn(
                $sql,
                ['x' => $query->longitude, 'y' => $query->latitude, 'count' => $count],
                ['count' => ParameterType::INTEGER],
            );
        } catch (Exception) {
            throw new LocationError('location_unavailable', 503);
        }

        return array_map(intval(...), $ids);
    }
}
