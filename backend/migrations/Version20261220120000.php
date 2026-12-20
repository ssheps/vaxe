<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261220120000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Editor-approved inputs, idempotent production work and private draft results';
    }

    public function up(Schema $schema): void
    {
        $this->addSql(<<<'SQL'
            CREATE TABLE generation_briefs (
                id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                locality_id INT NOT NULL REFERENCES localities(id),
                revision INT NOT NULL CHECK (revision > 0),
                slot VARCHAR(8) NOT NULL CHECK (slot IN ('cover','solo','skill','social')),
                locale VARCHAR(2) REFERENCES locales(code),
                CHECK ((slot='cover') = (locale IS NULL)),
                payload JSONB NOT NULL CHECK (jsonb_typeof(payload)='object'),
                reviewer TEXT NOT NULL CHECK (btrim(reviewer)<>''),
                approved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                expires_at TIMESTAMPTZ NOT NULL CHECK (expires_at>approved_at),
                revoked_at TIMESTAMPTZ,
                UNIQUE NULLS NOT DISTINCT (locality_id, slot, locale, revision)
            )
            SQL);
        $this->addSql(<<<'SQL'
            CREATE TABLE generation_batches (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                source TEXT NOT NULL CHECK (source IN ('cli','kafka')),
                report JSONB,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now()
            )
            SQL);
        $this->addSql(<<<'SQL'
            CREATE TABLE generation_jobs (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                brief_id BIGINT UNIQUE NOT NULL REFERENCES generation_briefs(id),
                batch_id UUID NOT NULL REFERENCES generation_batches(id),
                country_version BIGINT NOT NULL,
                city_version BIGINT NOT NULL,
                input_hash TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN
                    ('queued','running','cancelled','uncertain','failed','draft_ready','insufficient')),
                reason TEXT,
                reserved_day DATE NOT NULL DEFAULT (now() AT TIME ZONE 'UTC')::date,
                started_at TIMESTAMPTZ,
                finished_at TIMESTAMPTZ,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now()
            )
            SQL);
        $this->addSql('CREATE INDEX generation_budget ON generation_jobs(reserved_day)');
        $this->addSql(<<<'SQL'
            CREATE TABLE generation_artifacts (
                job_id UUID PRIMARY KEY REFERENCES generation_jobs(id),
                content JSONB NOT NULL,
                checksum TEXT NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                decision TEXT NOT NULL DEFAULT 'in_review' CHECK (decision IN ('in_review','rejected','approved','published','withdrawn')),
                reviewer TEXT,
                decided_at TIMESTAMPTZ,
                CHECK (decision='in_review' OR (btrim(reviewer)<>'' AND reviewer IS NOT NULL AND decided_at IS NOT NULL))
            )
            SQL);
        $this->addSql(<<<'SQL'
            CREATE TABLE generation_inbox (
                event_id UUID PRIMARY KEY,
                input_hash TEXT NOT NULL,
                report JSONB NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now()
            )
            SQL);
    }

    public function down(Schema $schema): void
    {
        $this->throwIrreversibleMigrationException('Preserve editorial history.');
    }
}
