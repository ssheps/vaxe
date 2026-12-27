<?php

declare(strict_types=1);

namespace App\Repository;

use App\Service\Events\EventStore;
use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Types\Types;

/** @phpstan-import-type EventRow from EventStore */
final readonly class PostgresEvents implements EventStore
{
    private const int LIST_LIMIT = 50;
    /** Events may be held this far from the zone of the city. */
    public const int NEAR_METRES = 5000;
    private const string CONFIRMED = <<<'SQL'
        SELECT count(*) FROM events m WHERE m.author_id=%s
            AND EXISTS (SELECT 1 FROM event_participants x WHERE x.event_id=m.id AND x.met)
        SQL;

    public function __construct(private Connection $db)
    {
    }

    public function find(string $id, ?string $viewerId, string $locale): ?array
    {
        return $this->rows('e.id=:id', ['id' => $id], $viewerId, $locale)[0] ?? null;
    }

    public function upcoming(string $city, ?string $viewerId, string $locale, \DateTimeImmutable $now): array
    {
        return $this->rows(<<<'SQL'
            l.slug=:city AND e.starts_at>:now
            AND (e.status='published' OR (e.status IN ('review', 'rejected') AND e.author_id=CAST(:viewer AS uuid)))
            SQL, ['city' => $city, 'now' => $now], $viewerId, $locale);
    }

    public function started(string $city, string $viewerId, string $locale, \DateTimeImmutable $since, \DateTimeImmutable $now): array
    {
        return $this->rows(<<<'SQL'
            l.slug=:city AND e.starts_at<=:now AND e.starts_at>:since AND e.status='published'
            AND (e.author_id=CAST(:viewer AS uuid) OR p.status='going')
            SQL, ['city' => $city, 'now' => $now, 'since' => $since], $viewerId, $locale);
    }

    /**
     * @param array<string, mixed> $values
     *
     * @return list<EventRow>
     */
    private function rows(string $where, array $values, ?string $viewerId, string $locale): array
    {
        $meetings = sprintf(self::CONFIRMED, 'e.author_id');
        $rows = $this->db->fetchAllAssociative(<<<SQL
            SELECT e.*, l.slug AS city_slug, l.name AS city_vi, l.name_ru AS city_ru, l.name_en AS city_en,
                a.name AS author_name, a.email AS author_email, a.locale AS author_locale,
                to_char(e.local_time, 'HH24:MI') AS clock, extract(epoch FROM e.starts_at)::bigint AS starts,
                coalesce(ph.approved, false) AS photo_approved, p.status AS joined, p.met,
                (SELECT count(*) FROM event_participants g WHERE g.event_id=e.id AND g.status='going') AS going,
                (SELECT count(*) FROM event_comments c WHERE c.event_id=e.id) AS comments,
                (SELECT count(*) FROM event_likes k WHERE k.event_id=e.id) AS likes,
                EXISTS (SELECT 1 FROM event_likes k WHERE k.event_id=e.id AND k.account_id=CAST(:viewer AS uuid)) AS liked,
                ($meetings) AS author_meetings
            FROM events e JOIN localities l ON l.id=e.locality_id JOIN accounts a ON a.id=e.author_id
            LEFT JOIN photos ph ON ph.id=e.photo_id
            LEFT JOIN event_participants p ON p.event_id=e.id AND p.account_id=CAST(:viewer AS uuid)
            WHERE $where
            ORDER BY e.starts_at, e.id LIMIT :limit
            SQL, $values + ['viewer' => $viewerId, 'limit' => self::LIST_LIMIT], [
                'now' => Types::DATETIMETZ_IMMUTABLE, 'since' => Types::DATETIMETZ_IMMUTABLE,
            ]);
        $number = static fn (mixed $value): ?float => $value === null ? null : (float) $value;

        return array_map(static fn (array $row): array => [
            'id' => $row['id'],
            'citySlug' => $row['city_slug'],
            'cityName' => $row['city_'.$locale] ?? $row['city_en'],
            'authorId' => $row['author_id'],
            'authorName' => $row['author_name'],
            'authorEmail' => $row['author_email'],
            'authorLocale' => $row['author_locale'],
            'authorMeetings' => (int) $row['author_meetings'],
            'kind' => $row['kind'],
            'title' => $row['title'],
            'about' => $row['about'],
            'date' => $row['local_date'],
            'time' => $row['clock'],
            'startsAt' => (int) $row['starts'],
            'place' => $row['place'],
            'lat' => $number($row['lat']),
            'lng' => $number($row['lng']),
            'areaCode' => $row['area_code'],
            'areaLat' => $number($row['area_lat']),
            'areaLng' => $number($row['area_lng']),
            'picture' => $row['picture'],
            'photoId' => $row['photo_id'],
            'photoApproved' => (bool) $row['photo_approved'],
            'approve' => (bool) $row['approve'],
            'status' => $row['status'],
            'howKind' => $row['how_kind'],
            'howValue' => $row['how_value'],
            'howPhotoId' => $row['how_photo_id'],
            'going' => (int) $row['going'],
            'comments' => (int) $row['comments'],
            'likes' => (int) $row['likes'],
            'joined' => $row['joined'],
            'met' => $row['met'],
            'liked' => (bool) $row['liked'],
        ], $rows);
    }

    public function byRequest(string $authorId, string $requestId): ?string
    {
        $id = $this->db->fetchOne('SELECT id FROM events WHERE author_id=? AND request_id=?', [$authorId, $requestId]);

        return $id === false ? null : (string) $id;
    }

    public function add(array $event, \DateTimeImmutable $now): void
    {
        $this->db->executeStatement(<<<'SQL'
            INSERT INTO events(id,request_id,locality_id,author_id,kind,title,about,local_date,local_time,time_zone,starts_at,
                place,lat,lng,area_code,area_lat,area_lng,picture,photo_id,approve,status,created_at)
            SELECT :id,:requestId,l.id,:authorId,:kind,:title,:about,:date,:time,:timeZone,:startsAt,
                :place,:lat,:lng,:areaCode,:areaLat,:areaLng,:picture,:photoId,:approve,'published',:now
            FROM localities l WHERE l.slug=:city
            SQL, $event + ['now' => $now], [
                'startsAt' => Types::DATETIMETZ_IMMUTABLE, 'now' => Types::DATETIMETZ_IMMUTABLE, 'approve' => Types::BOOLEAN,
            ]);
    }

    public function covers(string $city, float $lat, float $lng): bool
    {
        return $this->db->fetchOne(<<<'SQL'
            SELECT 1 FROM locality_areas a JOIN localities l ON l.id=a.locality_id
            WHERE l.slug=? AND a.active AND ST_DWithin(a.shape::geography, ST_SetSRID(ST_MakePoint(?,?),4326)::geography, ?)
            SQL, [$city, $lng, $lat, self::NEAR_METRES]) !== false;
    }

    public function lock(string $id): void
    {
        $this->db->executeStatement('SELECT 1 FROM events WHERE id=? FOR UPDATE', [$id]);
    }

    public function cancel(string $id): void
    {
        $this->db->executeStatement("UPDATE events SET status='cancelled' WHERE id=?", [$id]);
    }

    public function setHow(string $id, string $kind, ?string $value, ?string $photoId): void
    {
        $this->db->executeStatement('UPDATE events SET how_kind=?, how_value=?, how_photo_id=? WHERE id=?', [$kind, $value, $photoId, $id]);
    }

    public function confirmedMeetings(string $authorId): int
    {
        return (int) $this->db->fetchOne(sprintf(self::CONFIRMED, '?'), [$authorId]);
    }

    public function unfinished(string $authorId, \DateTimeImmutable $now): ?string
    {
        $id = $this->db->fetchOne(<<<'SQL'
            SELECT e.id FROM events e WHERE e.author_id=? AND e.status IN ('review', 'published')
                AND (e.starts_at>? OR EXISTS (SELECT 1 FROM event_participants p WHERE p.event_id=e.id AND p.status='going'))
            ORDER BY e.starts_at DESC, e.id LIMIT 1
            SQL, [$authorId, $now], [1 => Types::DATETIMETZ_IMMUTABLE]);

        return $id === false ? null : (string) $id;
    }

    public function unasked(\DateTimeImmutable $endedBefore): array
    {
        $rows = $this->db->fetchAllAssociative(<<<'SQL'
            SELECT id, author_id FROM events WHERE status='published' AND asked_at IS NULL AND starts_at<?
            ORDER BY starts_at, id LIMIT 200
            SQL, [$endedBefore], [Types::DATETIMETZ_IMMUTABLE]);

        return array_map(static fn (array $row): array => ['id' => $row['id'], 'authorId' => $row['author_id']], $rows);
    }

    public function markAsked(string $id, \DateTimeImmutable $now): void
    {
        $this->db->executeStatement('UPDATE events SET asked_at=? WHERE id=?', [$now, $id], [Types::DATETIMETZ_IMMUTABLE]);
    }
}
