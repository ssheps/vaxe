<?php

declare(strict_types=1);

namespace App\Repository;

use App\Service\Places\PlaceStore;
use App\Service\Places\PlaceText;
use Doctrine\DBAL\Connection;

/**
 * @phpstan-import-type Found from PlaceStore
 * @phpstan-import-type Packed from PlaceStore
 */
final readonly class PostgresPlaces implements PlaceStore
{
    private const string FIELDS = 'p.kind, p.name, p.name_ru, p.name_en, p.address, ST_Y(p.point) AS lat, ST_X(p.point) AS lng';
    private const string CITY = 'city_places p JOIN localities l ON l.id=p.locality_id AND l.slug=:city';

    public function __construct(private Connection $db)
    {
    }

    public function search(string $city, array $words, ?string $number, int $limit): array
    {
        [$where, $values] = $this->having($words);
        $rows = $this->db->fetchAllAssociative(
            'SELECT '.self::FIELDS.' FROM '.self::CITY.' WHERE '.$where.($number === null ? " AND p.kind<>'house'" : '').<<<'SQL'
                 ORDER BY p.kind='house' AND p.title=:number DESC, starts_with(p.title, :title) DESC,
                    -- An alley is written as "Kiệt 82 Nguyễn Văn Linh": seven of them would hide the cafés of the street.
                    p.kind='street' AND p.title ~ '^(kiet|hem|ngo|ngach|k[0-9]+|h[0-9]+) ',
                    array_position(ARRAY['street','place','house'], p.kind::text), length(p.title), p.title, p.id
                LIMIT :limit
                SQL,
            $values + ['city' => $city, 'number' => $number ?? '', 'title' => implode(' ', array_diff($words, ['duong'])), 'limit' => $limit],
        );

        return array_map($this->read(...), $rows);
    }

    public function neighbour(string $city, array $words, int $number, int $range): ?array
    {
        [$where, $values] = $this->having($words);
        $row = $this->db->fetchAssociative(
            'SELECT '.self::FIELDS.' FROM '.self::CITY.' WHERE '.$where.<<<'SQL'
                 AND p.kind='house' AND abs(p.house-:number)<=:range
                ORDER BY length(p.address), abs(p.house-:number), p.id LIMIT 1
                SQL,
            $values + ['city' => $city, 'number' => $number, 'range' => $range],
        );

        return $row === false ? null : $this->read($row);
    }

    public function around(string $city, float $lat, float $lng, int $metres): array
    {
        $rows = $this->db->fetchAllAssociative(
            'SELECT DISTINCT ON (p.kind) '.self::FIELDS.', ST_Distance(p.shape::geography, here.at::geography) AS metres FROM '.self::CITY.<<<'SQL'
                 CROSS JOIN (SELECT ST_SetSRID(ST_MakePoint(:lng, :lat), 4326) AS at) here
                WHERE p.shape && ST_Buffer(here.at::geography, :metres)::geometry
                ORDER BY p.kind, metres, p.id
                SQL,
            ['city' => $city, 'lat' => $lat, 'lng' => $lng, 'metres' => $metres],
        );

        return array_map(fn (array $row): array => $this->read($row) + ['metres' => (float) $row['metres']], $rows);
    }

    public function replace(string $city, iterable $places): ?int
    {
        return $this->db->transactional(function () use ($city, $places): ?int {
            $id = $this->db->fetchOne('SELECT id FROM localities WHERE slug=? FOR UPDATE', [$city]);
            if ($id === false) {
                return null;
            }
            $this->db->executeStatement('DELETE FROM city_places WHERE locality_id=?', [$id]);
            foreach ($places as $place) {
                $this->add((int) $id, $place);
            }
            // Nobody can pick what the server would refuse as too far from the city.
            $this->db->executeStatement(<<<'SQL'
                DELETE FROM city_places p WHERE p.locality_id=:id AND NOT EXISTS (
                    SELECT 1 FROM locality_areas a WHERE a.locality_id=:id AND a.active
                        AND ST_DWithin(a.shape::geography, p.point::geography, :metres)
                )
                SQL, ['id' => $id, 'metres' => PostgresEvents::NEAR_METRES]);
            // One of ten WinMarts is recognised by its street.
            $this->db->executeStatement(<<<'SQL'
                UPDATE city_places p SET address=(
                    SELECT s.name FROM city_places s
                    WHERE s.locality_id=:id AND s.kind='street' AND ST_DWithin(s.shape, p.point, 0.0015)
                    ORDER BY s.shape <-> p.point LIMIT 1
                ) WHERE p.locality_id=:id AND p.kind='place' AND p.address IS NULL
                SQL, ['id' => $id]);

            return (int) $this->db->fetchOne('SELECT count(*) FROM city_places WHERE locality_id=?', [$id]);
        });
    }

    /** @param Packed $place */
    private function add(int $city, array $place): void
    {
        $line = static fn (array $points): string => '('.implode(',', array_map(static fn (array $at): string => $at[0].' '.$at[1], $points)).')';
        $street = $place['kind'] === 'street';
        $house = $place['kind'] === 'house';
        $names = implode(' ', array_filter([$place['name'], $place['nameRu'], $place['nameEn']]));
        $this->db->executeStatement(<<<'SQL'
            INSERT INTO city_places(locality_id,kind,name,name_ru,name_en,address,house,title,search,point,shape)
            SELECT :city,:kind,:name,:ru,:en,:address,:house,:title,:search,
                -- The middle of the longest part of a street lies on the street.
                CASE WHEN :kind='street' THEN (
                    SELECT ST_LineInterpolatePoint(part.geom, 0.5) FROM ST_Dump(ST_LineMerge(g.shape)) part
                    ORDER BY ST_Length(part.geom) DESC LIMIT 1
                ) ELSE g.shape END, g.shape
            FROM (SELECT ST_GeomFromText(:shape, 4326) AS shape) g
            SQL, [
            'city' => $city,
            'kind' => $place['kind'],
            'name' => $place['name'],
            'ru' => $place['nameRu'],
            'en' => $place['nameEn'],
            'address' => $place['address'],
            'house' => $house && preg_match('/\d{1,6}/', $place['name'], $digits) ? (int) $digits[0] : null,
            'title' => PlaceText::plain($place['name']),
            // The leading space lets the search ask for a beginning of a word.
            'search' => ' '.PlaceText::plain($names.' '.($street ? 'đường' : '').' '.($place['address'] === null ? '' : 'đường '.$place['address'])),
            'shape' => $street
                ? 'MULTILINESTRING('.implode(',', array_map($line, $place['lines'])).')'
                : 'POINT'.$line([$place['lines'][0][0]]),
        ]);
    }

    /**
     * @param non-empty-list<string> $words
     *
     * @return array{string, array<string, string>}
     */
    private function having(array $words): array
    {
        $where = [];
        $values = [];
        foreach ($words as $i => $word) {
            // PlaceText leaves only letters, digits and slashes, so there is nothing to escape.
            $where[] = 'p.search LIKE :word'.$i;
            $values['word'.$i] = '% '.$word.'%';
        }

        return [implode(' AND ', $where), $values];
    }

    /**
     * @param array<string, mixed> $row
     *
     * @return Found
     */
    private function read(array $row): array
    {
        return [
            'kind' => $row['kind'], 'name' => $row['name'], 'nameRu' => $row['name_ru'], 'nameEn' => $row['name_en'],
            'address' => $row['address'], 'lat' => round((float) $row['lat'], 6), 'lng' => round((float) $row['lng'], 6),
        ];
    }
}
