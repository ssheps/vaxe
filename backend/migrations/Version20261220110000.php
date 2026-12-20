<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261220110000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Expand the existing directory and add editorial languages';
    }

    public function up(Schema $schema): void
    {
        $this->addSql("SET LOCAL lock_timeout = '5s'");
        $this->addSql('CREATE EXTENSION IF NOT EXISTS postgis');
        $this->addSql(<<<'SQL'
            CREATE TABLE locales (
                code VARCHAR(2) PRIMARY KEY CHECK (code ~ '^[a-z]{2}$'),
                generation_enabled BOOLEAN NOT NULL DEFAULT false
            )
            SQL);
        foreach (['countries', 'localities'] as $table) {
            $this->addSql(<<<SQL
                ALTER TABLE $table
                    ADD name_ru VARCHAR(255) CHECK (btrim(name_ru) <> ''),
                    ADD name_en VARCHAR(255) CHECK (btrim(name_en) <> ''),
                    ADD is_supported BOOLEAN NOT NULL DEFAULT false,
                    ADD support_version BIGINT NOT NULL DEFAULT 0
                SQL);
        }
        $this->addSql(<<<'SQL'
            ALTER TABLE localities
                ADD is_listed BOOLEAN NOT NULL DEFAULT false,
                ADD time_zone VARCHAR(64),
                ADD geoname_id BIGINT UNIQUE CHECK (geoname_id > 0),
                ADD cover_template VARCHAR(3) NOT NULL DEFAULT 'A00' CHECK (cover_template ~ '^A(0[0-9]|10)$'),
                ADD cover_hash VARCHAR(64) CHECK (cover_hash ~ '^[a-f0-9]{64}$'),
                ADD CONSTRAINT supported_zone CHECK (NOT is_supported OR time_zone IS NOT NULL)
            SQL);
        $this->addSql("ALTER TABLE notes ADD original_locale VARCHAR(2) REFERENCES locales(code), ADD valid_until TIMESTAMP(0) WITH TIME ZONE DEFAULT NULL");
        $this->addSql('CREATE INDEX notes_original_locale ON notes (original_locale)');
        $this->addSql('CREATE INDEX translation_locale ON note_translations (locale)');
        $this->addSql(<<<'SQL'
            CREATE TABLE locality_areas (
                locality_id INT REFERENCES localities(id) NOT NULL,
                revision INT NOT NULL CHECK (revision > 0),
                source TEXT NOT NULL,
                license TEXT NOT NULL,
                reviewer TEXT NOT NULL,
                approved_at TIMESTAMPTZ NOT NULL,
                active BOOLEAN NOT NULL DEFAULT false,
                shape geometry(MultiPolygon,4326) NOT NULL,
                PRIMARY KEY (locality_id, revision),
                CHECK (ST_IsValid(shape) AND NOT ST_IsEmpty(shape)
                    AND ST_CoveredBy(shape,ST_MakeEnvelope(-180,-89.99,180,89.99,4326))
                    AND ST_XMax(shape)-ST_XMin(shape) < 180)
            )
            SQL);
        $this->addSql('CREATE UNIQUE INDEX locality_active_area ON locality_areas (locality_id) WHERE active');
        $this->addSql('CREATE INDEX locality_shape ON locality_areas USING gist (shape) WHERE active');
        $this->addSql('CREATE INDEX locality_radius ON locality_areas USING gist ((shape::geography)) WHERE active');
        $this->addSql(<<<'SQL'
            CREATE TABLE support_audit (
                id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                actor TEXT NOT NULL, reason TEXT NOT NULL, changed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                locality_id INT REFERENCES localities(id), country_code VARCHAR(2) REFERENCES countries(code),
                previous JSONB NOT NULL, current_flags JSONB NOT NULL,
                CHECK (num_nonnulls(locality_id,country_code)=1)
            )
            SQL);
    }

    public function down(Schema $schema): void
    {
        $this->throwIrreversibleMigrationException('Preserve directory identities, language links and audit data.');
    }
}
