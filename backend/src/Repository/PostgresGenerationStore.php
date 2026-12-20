<?php

declare(strict_types=1);

namespace App\Repository;

use App\Dto\GenerationJob;
use App\Dto\GenerationRequest;
use App\Service\GenerationStore;
use Doctrine\DBAL\Connection;
use Symfony\Component\Messenger\MessageBusInterface;

final readonly class PostgresGenerationStore implements GenerationStore
{
    public function __construct(private Connection $db, private MessageBusInterface $bus)
    {
    }

    public function schedule(GenerationRequest $request): array
    {
        return $this->db->transactional(function () use ($request): array {
            // Serialize admissions only. The same DB connection backs the async transport.
            $this->db->executeStatement('SELECT pg_advisory_xact_lock(74002)');
            $event = $request->eventId;
            $hash = hash('sha256', json_encode($request, JSON_THROW_ON_ERROR));
            if ($event !== null) {
                $row = $this->db->fetchAssociative('SELECT * FROM generation_inbox WHERE event_id=?', [$event]);
                if ($row) {
                    if ($row['input_hash'] !== $hash) {
                        throw new \InvalidArgumentException('event_id_conflict');
                    }

                    return json_decode($row['report'], true, flags: JSON_THROW_ON_ERROR);
                }
            }
            if ($request->locale !== null) {
                $language = $this->db->fetchAssociative('SELECT generation_enabled FROM locales WHERE code=? FOR SHARE', [$request->locale]);
                if (!$language || !$language['generation_enabled']) {
                    throw new \InvalidArgumentException($language ? 'generation_locale_disabled' : 'unknown_locale');
                }
            }
            $cities = [];
            foreach ($request->cities as $value) {
                $city = $this->city($value, $request->country);
                if (!$city['available']) {
                    throw new \InvalidArgumentException('city_unsupported');
                }
                if ($event !== null && ($city['country_version'] !== $request->countryVersion || $city['city_version'] !== $request->cityVersion)) {
                    throw new \InvalidArgumentException('stale_support');
                }
                $cities[$city['id']] = $city;
            }
            ksort($cities);
            $batch = $request->dryRun ? null : $this->db->fetchOne(
                'INSERT INTO generation_batches(source) VALUES (?) RETURNING id', [$event ? 'kafka' : 'cli'],
            );
            $report = ['batchId' => $batch, 'kind' => $request->kind, 'locale' => $request->locale,
                'cities' => [], 'errors' => []];
            $budget = $this->remaining();
            $blocked = $accepted = 0;
            foreach ($cities as $city) {
                $slots = [];
                foreach ($request->slots() as $slot) {
                    $brief = $this->db->fetchAssociative(<<<'SQL'
                        SELECT b.id, b.revision, b.payload, b.expires_at>now() AND b.revoked_at IS NULL AS usable,
                            j.id AS job_id, j.status, j.reason
                        FROM generation_briefs b LEFT JOIN generation_jobs j ON j.brief_id=b.id
                        WHERE b.locality_id=? AND b.slot=? AND b.locale IS NOT DISTINCT FROM ?
                        ORDER BY b.revision DESC LIMIT 1 FOR SHARE OF b
                        SQL, [$city['id'], $slot, $request->locale]);
                    $reason = $slot === 'cover' ? 'missing_scene' : 'missing_facts';
                    $job = null;
                    $status = 'blocked';
                    if ($brief && $request->briefVersion !== null && $brief['revision'] !== $request->briefVersion) {
                        throw new \InvalidArgumentException('stale_brief');
                    }
                    if ($brief && $brief['usable'] && ($slot !== 'cover' || $city['cover_template'] !== 'A00')) {
                        $input = json_decode($brief['payload'], true, flags: JSON_THROW_ON_ERROR);
                        if (!empty($input[$slot === 'cover' ? 'scene' : 'facts'])) {
                            $reason = null;
                            $job = $brief['job_id'];
                            if ($job) {
                                $status = $brief['status'];
                                $reason = $brief['reason'];
                            } else {
                                if (--$budget < 0) {
                                    throw new \DomainException('quota_exceeded');
                                }
                                $status = $request->dryRun ? 'would_queue' : 'queued';
                                if (!$request->dryRun) {
                                    $job = $this->db->fetchOne(<<<'SQL'
                                        INSERT INTO generation_jobs(brief_id,batch_id,country_version,city_version,input_hash)
                                        VALUES(?,?,?,?,?) RETURNING id
                                        SQL, [$brief['id'], $batch, $city['country_version'], $city['city_version'], hash('sha256', $brief['payload'])]);
                                    $this->bus->dispatch(new GenerationJob($job));
                                }
                            }
                        }
                    }
                    if (in_array($status, ['queued','running','draft_ready','would_queue'], true)) {
                        ++$accepted;
                    } else {
                        ++$blocked;
                    }
                    $slots[] = ['slot' => $slot,'status' => $status,'jobId' => $job,'reason' => $reason];
                }
                $report['cities'][] = ['cityId' => $city['id'], 'slug' => $city['slug'], 'requested' => $request->count, 'slots' => $slots];
            }
            $report['status'] = $blocked ? ($accepted ? 'partial' : 'blocked') : ($request->dryRun ? 'planned' : 'accepted');
            if ($batch !== null) {
                $json = json_encode($report, JSON_THROW_ON_ERROR);
                $this->db->update('generation_batches', ['report' => $json], ['id' => $batch]);
                if ($event !== null) {
                    $this->db->insert('generation_inbox', ['event_id' => $event, 'input_hash' => $hash, 'report' => $json]);
                }
            }

            return $report;
        });
    }

    private function remaining(): int
    {
        return 80 - (int) $this->db->fetchOne("SELECT COUNT(*) FROM generation_jobs WHERE reserved_day=(now() AT TIME ZONE 'UTC')::date");
    }

    /** @return array<string,mixed> */
    private function city(string|int $value, ?string $country): array
    {
        $args = [$value];
        $filter = 'l.id=?';
        if (is_string($value)) {
            $term = mb_strtolower((string) \Normalizer::normalize((string) preg_replace('/\s+/u', ' ', trim($value))));
            $args = [$term, $term, $term];
            $filter = '(l.slug=? OR lower(l.name_ru)=? OR lower(l.name_en)=?)';
        }
        if ($country !== null) {
            $filter .= ' AND c.code=?';
            $args[] = $country;
        }
        $rows = $this->db->fetchAllAssociative(<<<SQL
            SELECT l.id, l.slug, l.cover_template, l.is_supported AND c.is_supported AS available,
                c.support_version AS country_version, l.support_version AS city_version
            FROM countries c JOIN localities l ON c.code=l.country_code WHERE $filter
            ORDER BY l.id LIMIT 2 FOR SHARE OF c,l
            SQL, $args);
        if (count($rows) !== 1) {
            throw new \InvalidArgumentException($rows ? 'ambiguous_city' : 'unknown_city');
        }

        return $rows[0];
    }

    public function statuses(array $ids): array
    {
        return $ids ? $this->db->fetchAllKeyValue(
            'SELECT id,status FROM generation_jobs WHERE id IN (?)', [$ids], [\Doctrine\DBAL\ArrayParameterType::STRING],
        ) : [];
    }

    /** @return array<string,mixed>|null */
    private function input(string $id, string $status): ?array
    {
        $row = $this->db->fetchAssociative(<<<'SQL'
            SELECT j.*, b.slot, b.locale, b.payload, b.locality_id, l.name_en AS city, l.country_code, l.cover_template,
                j.reserved_day=(now() AT TIME ZONE 'UTC')::date AS today,
                l.is_supported AND c.is_supported AND j.city_version=l.support_version AND j.country_version=c.support_version
                AND b.expires_at>now() AND b.revoked_at IS NULL
                AND (b.locale IS NULL OR EXISTS (SELECT FROM locales WHERE code=b.locale AND generation_enabled))
                AND NOT EXISTS (SELECT FROM generation_briefs newer WHERE newer.locality_id=b.locality_id
                    AND newer.slot=b.slot AND newer.locale IS NOT DISTINCT FROM b.locale AND newer.revision>b.revision) AS eligible
            FROM generation_jobs j JOIN generation_briefs b ON b.id=j.brief_id
            JOIN localities l ON l.id=b.locality_id JOIN countries c ON c.code=l.country_code
            WHERE j.id=? AND j.status=? FOR UPDATE OF j FOR SHARE OF b,l,c
            SQL, [$id, $status]);

        return $row ?: null;
    }

    public function claim(string $jobId): ?array
    {
        return $this->db->transactional(function () use ($jobId): ?array {
            $this->db->executeStatement('SELECT pg_advisory_xact_lock(74002)');
            $row = $this->input($jobId, 'queued');
            if (!$row) {
                // An unacknowledged attempt is never replayed against a model.
                $this->db->executeStatement("UPDATE generation_jobs SET status='uncertain' WHERE id=? AND status='running' AND started_at<now()-interval '15 minutes'", [$jobId]);

                return null;
            }
            if (!$row['eligible'] || $row['input_hash'] !== hash('sha256', $row['payload']) || (!$row['today'] && $this->remaining() < 1)) {
                $this->db->executeStatement("UPDATE generation_jobs SET status='cancelled', reason='ineligible' WHERE id=?", [$jobId]);

                return null;
            }
            $this->db->executeStatement("UPDATE generation_jobs SET status='running',started_at=now(),reserved_day=(now() AT TIME ZONE 'UTC')::date WHERE id=?", [$jobId]);
            $row['payload'] = json_decode($row['payload'], true, flags: JSON_THROW_ON_ERROR);

            return $row;
        });
    }

    public function finish(string $jobId, string $status, ?string $reason, ?array $artifact): void
    {
        $this->db->transactional(function () use ($jobId, $status, $reason, $artifact): void {
            $row = $this->input($jobId, 'running');
            if (!$row) {
                return;
            }
            if (!$row['eligible'] || $row['input_hash'] !== hash('sha256', $row['payload'])) {
                $status = 'cancelled';
                $reason = 'ineligible';
                $artifact = null;
            }
            if ($artifact !== null) {
                $content = json_encode($artifact, JSON_THROW_ON_ERROR);
                $this->db->insert('generation_artifacts', ['job_id' => $jobId, 'content' => $content, 'checksum' => hash('sha256', $content)]);
            }
            $this->db->executeStatement('UPDATE generation_jobs SET status=?,reason=?,finished_at=now() WHERE id=?', [$status, $reason, $jobId]);
        });
    }
}
