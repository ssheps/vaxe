<?php

declare(strict_types=1);

namespace App\Repository;

use App\Service\BuildCityConfig;
use App\Service\CityConfigCatalog;
use App\Service\CityConfigStore;
use Doctrine\DBAL\Connection;

/** @phpstan-import-type Config from BuildCityConfig */
final readonly class PostgresCityConfigs implements CityConfigStore, CityConfigCatalog
{
    public function __construct(private Connection $db)
    {
    }

    public function find(string $citySlug): ?array
    {
        $row = $this->db->fetchAssociative(<<<'SQL'
            SELECT l.time_zone, coalesce(cc.version, 0) AS version, cc.config,
                ST_XMin(zone.box) AS west, ST_YMin(zone.box) AS south, ST_XMax(zone.box) AS east, ST_YMax(zone.box) AS north
            FROM localities l JOIN countries c ON c.code=l.country_code
            LEFT JOIN city_configs cc ON cc.locality_id=l.id
            LEFT JOIN LATERAL (
                SELECT ST_Extent(ST_Buffer(a.shape::geography, ?)::geometry) AS box
                FROM locality_areas a WHERE a.locality_id=l.id AND a.active
            ) zone ON true
            WHERE l.slug=? AND l.is_listed AND l.is_supported AND c.is_supported
            SQL, [PostgresEvents::NEAR_METRES, $citySlug]);
        if ($row === false) {
            return null;
        }

        return [
            'timeZone' => $row['time_zone'],
            'version' => (int) $row['version'],
            'config' => $this->decode($row['config']),
            'bounds' => $row['west'] === null ? null : array_map(
                static fn (string $side): float => round((float) $row[$side], 4),
                ['west', 'south', 'east', 'north'],
            ),
        ];
    }

    public function all(): array
    {
        $rows = $this->db->fetchAllAssociative(<<<'SQL'
            SELECT l.slug, l.name_ru AS name, l.is_listed AND l.is_supported AND c.is_supported AS open,
                coalesce(cc.version, 0) AS version
            FROM localities l JOIN countries c ON c.code=l.country_code
            LEFT JOIN city_configs cc ON cc.locality_id=l.id
            ORDER BY l.name_ru, l.id LIMIT 500
            SQL);

        return array_map(static fn (array $row): array => [
            'slug' => $row['slug'], 'name' => $row['name'], 'open' => (bool) $row['open'], 'version' => (int) $row['version'],
        ], $rows);
    }

    public function get(string $citySlug): ?array
    {
        $row = $this->db->fetchAssociative(<<<'SQL'
            SELECT l.slug, l.name_ru AS name, c.name_ru AS country, l.time_zone,
                l.is_listed AND l.is_supported AND c.is_supported AS open,
                coalesce(cc.version, 0) AS version, cc.config,
                to_char(cc.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS updated_at
            FROM localities l JOIN countries c ON c.code=l.country_code
            LEFT JOIN city_configs cc ON cc.locality_id=l.id
            WHERE l.slug=?
            SQL, [$citySlug]);

        return $row === false ? null : [
            'slug' => $row['slug'], 'name' => $row['name'], 'country' => $row['country'], 'timeZone' => $row['time_zone'],
            'open' => (bool) $row['open'], 'version' => (int) $row['version'], 'updatedAt' => $row['updated_at'],
            'config' => $this->decode($row['config']),
        ];
    }

    /** @return Config|null */
    private function decode(?string $json): ?array
    {
        /** @var Config|null $config Only save() writes here, after BuildCityConfig. */
        $config = $json === null ? null : json_decode($json, true, flags: JSON_THROW_ON_ERROR);

        return $config;
    }

    public function save(string $citySlug, array $config): ?int
    {
        $version = $this->db->fetchOne(<<<'SQL'
            INSERT INTO city_configs AS cc (locality_id, config)
            SELECT id, CAST(:config AS jsonb) FROM localities WHERE slug=:slug
            ON CONFLICT (locality_id) DO UPDATE SET
                config = excluded.config,
                version = cc.version + (cc.config IS DISTINCT FROM excluded.config)::int,
                updated_at = CASE WHEN cc.config IS DISTINCT FROM excluded.config THEN now() ELSE cc.updated_at END
            RETURNING version
            SQL, ['slug' => $citySlug, 'config' => json_encode($config, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE)]);

        return $version === false ? null : (int) $version;
    }
}
