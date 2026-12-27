<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261226120000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Accounts, sign-in, events with participants, comments and likes, letters and the demo sign-in';
    }

    public function up(Schema $schema): void
    {
        $this->addSql(<<<'SQL'
            CREATE TABLE accounts (
                id UUID PRIMARY KEY,
                name VARCHAR(40) CHECK (btrim(name) <> ''),
                email VARCHAR(254) NOT NULL UNIQUE CHECK (email = lower(btrim(email)) AND email <> ''),
                locale VARCHAR(2) NOT NULL REFERENCES locales(code),
                created_at TIMESTAMPTZ NOT NULL DEFAULT now()
            )
            SQL);
        $this->addSql(<<<'SQL'
            CREATE TABLE account_identities (
                provider VARCHAR(10) NOT NULL CHECK (provider IN ('google', 'apple')),
                subject VARCHAR(255) NOT NULL,
                account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                PRIMARY KEY (provider, subject)
            )
            SQL);
        $this->addSql(<<<'SQL'
            CREATE TABLE account_sessions (
                token_hash VARCHAR(64) PRIMARY KEY,
                account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                expires_at TIMESTAMPTZ NOT NULL
            )
            SQL);
        $this->addSql(<<<'SQL'
            CREATE TABLE sign_in_codes (
                id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                email VARCHAR(254) NOT NULL,
                code_hash VARCHAR(64) NOT NULL,
                attempts SMALLINT NOT NULL DEFAULT 0,
                created_at TIMESTAMPTZ NOT NULL,
                expires_at TIMESTAMPTZ NOT NULL
            )
            SQL);
        $this->addSql('CREATE INDEX sign_in_codes_email ON sign_in_codes (email, id)');
        $this->addSql(<<<'SQL'
            CREATE TABLE photos (
                id UUID PRIMARY KEY,
                account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
                approved BOOLEAN NOT NULL DEFAULT false,
                bytes INT NOT NULL CHECK (bytes > 0),
                created_at TIMESTAMPTZ NOT NULL
            )
            SQL);
        $this->addSql('CREATE INDEX photos_account ON photos (account_id, created_at)');
        $this->addSql(<<<'SQL'
            CREATE TABLE events (
                id UUID PRIMARY KEY,
                request_id UUID NOT NULL,
                locality_id INT NOT NULL REFERENCES localities(id),
                author_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
                kind VARCHAR(40) NOT NULL,
                title VARCHAR(70) NOT NULL CHECK (btrim(title) <> ''),
                about VARCHAR(500) NOT NULL,
                local_date DATE NOT NULL,
                local_time TIME NOT NULL,
                time_zone VARCHAR(64) NOT NULL,
                starts_at TIMESTAMPTZ NOT NULL,
                place VARCHAR(80) NOT NULL CHECK (btrim(place) <> ''),
                lat DOUBLE PRECISION CHECK (lat BETWEEN -90 AND 90),
                lng DOUBLE PRECISION CHECK (lng BETWEEN -180 AND 180),
                area_code VARCHAR(40),
                area_lat DOUBLE PRECISION,
                area_lng DOUBLE PRECISION,
                picture VARCHAR(20) NOT NULL,
                photo_id UUID REFERENCES photos(id) ON DELETE SET NULL,
                approve BOOLEAN NOT NULL DEFAULT false,
                status VARCHAR(10) NOT NULL CHECK (status IN ('review', 'published', 'rejected', 'cancelled')),
                how_kind VARCHAR(10) CHECK (how_kind IN ('look', 'photo', 'telegram', 'whatsapp', 'link')),
                how_value VARCHAR(200),
                how_photo_id UUID REFERENCES photos(id) ON DELETE SET NULL,
                asked_at TIMESTAMPTZ,
                created_at TIMESTAMPTZ NOT NULL,
                UNIQUE (author_id, request_id),
                CHECK (num_nonnulls(lat, lng, area_lat, area_lng) IN (0, 4))
            )
            SQL);
        $this->addSql("CREATE INDEX events_feed ON events (locality_id, starts_at, id) WHERE status = 'published'");
        $this->addSql("CREATE INDEX events_unasked ON events (starts_at) WHERE status = 'published' AND asked_at IS NULL");
        $this->addSql(<<<'SQL'
            CREATE TABLE event_participants (
                event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
                account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
                status VARCHAR(10) NOT NULL CHECK (status IN ('going', 'asked', 'declined', 'left')),
                met BOOLEAN,
                joined_at TIMESTAMPTZ NOT NULL,
                PRIMARY KEY (event_id, account_id)
            )
            SQL);
        $this->addSql('CREATE INDEX event_participants_account ON event_participants (account_id)');
        $this->addSql(<<<'SQL'
            CREATE TABLE event_comments (
                id UUID PRIMARY KEY,
                event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
                account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
                body VARCHAR(300) NOT NULL CHECK (btrim(body) <> ''),
                created_at TIMESTAMPTZ NOT NULL
            )
            SQL);
        $this->addSql('CREATE INDEX event_comments_event ON event_comments (event_id, created_at, id)');
        $this->addSql('CREATE INDEX event_comments_account ON event_comments (account_id, created_at)');
        $this->addSql(<<<'SQL'
            CREATE TABLE event_likes (
                event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
                account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                PRIMARY KEY (event_id, account_id)
            )
            SQL);
        $this->addSql(<<<'SQL'
            CREATE TABLE event_reports (
                event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
                account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
                reason VARCHAR(300) NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                PRIMARY KEY (event_id, account_id)
            )
            SQL);
        $this->addSql(<<<'SQL'
            CREATE TABLE letters (
                id UUID PRIMARY KEY,
                email VARCHAR(254) NOT NULL,
                kind VARCHAR(20) NOT NULL,
                subject VARCHAR(200) NOT NULL,
                body TEXT NOT NULL,
                event_id UUID REFERENCES events(id) ON DELETE CASCADE,
                created_at TIMESTAMPTZ NOT NULL,
                sent_at TIMESTAMPTZ
            )
            SQL);
        $this->addSql('CREATE INDEX letters_email ON letters (email, created_at)');
        // The demo sign-in. Nothing writes here unless VAXE_DEMO is on.
        $this->addSql(<<<'SQL'
            CREATE TABLE demo_identities (
                id UUID PRIMARY KEY,
                device_hash VARCHAR(64) NOT NULL,
                provider VARCHAR(10) NOT NULL CHECK (provider IN ('google', 'apple')),
                name VARCHAR(40) NOT NULL,
                email VARCHAR(254) NOT NULL UNIQUE,
                created_at TIMESTAMPTZ NOT NULL
            )
            SQL);
        $this->addSql('CREATE INDEX demo_identities_device ON demo_identities (device_hash, provider)');
        $this->addSql(<<<'SQL'
            CREATE TABLE demo_grants (
                code_hash VARCHAR(64) PRIMARY KEY,
                identity_id UUID NOT NULL REFERENCES demo_identities(id) ON DELETE CASCADE,
                email VARCHAR(254) NOT NULL,
                expires_at TIMESTAMPTZ NOT NULL
            )
            SQL);
        $this->addSql(<<<'SQL'
            CREATE TABLE demo_mailboxes (
                device_hash VARCHAR(64) NOT NULL,
                email VARCHAR(254) NOT NULL,
                PRIMARY KEY (device_hash, email)
            )
            SQL);
    }

    public function down(Schema $schema): void
    {
        $this->throwIrreversibleMigrationException('Accounts and events belong to people.');
    }
}
