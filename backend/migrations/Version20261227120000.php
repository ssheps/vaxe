<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261227120000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Versions of legal documents and consents of people';
    }

    public function up(Schema $schema): void
    {
        $this->addSql(<<<'SQL'
            CREATE TABLE legal_documents (
                code VARCHAR(10) NOT NULL CHECK (code IN ('terms', 'data')),
                version INT NOT NULL CHECK (version > 0),
                locale VARCHAR(2) NOT NULL REFERENCES locales(code),
                title VARCHAR(200) NOT NULL CHECK (btrim(title) <> ''),
                body TEXT NOT NULL CHECK (btrim(body) <> ''),
                -- A draft works in development only.
                approved BOOLEAN NOT NULL,
                effective_at TIMESTAMPTZ NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                PRIMARY KEY (code, version, locale)
            )
            SQL);
        // People have agreed to these very words.
        $this->addSql(<<<'SQL'
            CREATE FUNCTION keep_legal_document() RETURNS trigger LANGUAGE plpgsql AS $$
            BEGIN
                RAISE EXCEPTION 'A legal document never changes: add the next version' USING ERRCODE = 'restrict_violation';
            END $$
            SQL);
        $this->addSql('CREATE TRIGGER legal_documents_keep BEFORE UPDATE OR DELETE ON legal_documents FOR EACH ROW EXECUTE FUNCTION keep_legal_document()');
        // Disappears together with the account.
        $this->addSql(<<<'SQL'
            CREATE TABLE account_consents (
                id UUID PRIMARY KEY,
                account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
                code VARCHAR(10) NOT NULL,
                version INT NOT NULL,
                locale VARCHAR(2) NOT NULL,
                accepted_at TIMESTAMPTZ NOT NULL,
                revoked_at TIMESTAMPTZ CHECK (revoked_at >= accepted_at),
                FOREIGN KEY (code, version, locale) REFERENCES legal_documents(code, version, locale)
            )
            SQL);
        $this->addSql('CREATE UNIQUE INDEX account_consents_active ON account_consents (account_id, code, version) WHERE revoked_at IS NULL');
        // Null: the account stays. Accounts that already exist stay without consents too.
        $this->addSql('ALTER TABLE accounts ADD COLUMN expires_at TIMESTAMPTZ');
        $this->addSql('CREATE INDEX accounts_expiring ON accounts (expires_at) WHERE expires_at IS NOT NULL');
    }

    public function down(Schema $schema): void
    {
        $this->throwIrreversibleMigrationException('Consents are the proof of what people have agreed to.');
    }
}
