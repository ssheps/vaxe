<?php

declare(strict_types=1);

namespace Vaxe\Documents\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261220150000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Hierarchical documents, shared tags and immutable revisions';
    }

    public function up(Schema $schema): void
    {
        $this->addSql(<<<'SQL'
            CREATE TABLE documents (
                id UUID PRIMARY KEY,
                parent_id UUID DEFAULT NULL REFERENCES documents(id) ON DELETE RESTRICT,
                slug VARCHAR(120) NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
                title VARCHAR(200) NOT NULL CHECK (btrim(title) <> ''),
                body TEXT NOT NULL,
                type VARCHAR(32) NOT NULL CHECK (type ~ '^[a-z][a-z0-9-]*$'),
                status VARCHAR(16) NOT NULL CHECK (status IN ('draft','active','implemented','obsolete')),
                position INT NOT NULL CHECK (position >= 0),
                version INT NOT NULL CHECK (version > 0),
                created_at TIMESTAMP(0) WITH TIME ZONE NOT NULL,
                updated_at TIMESTAMP(0) WITH TIME ZONE NOT NULL,
                archived_at TIMESTAMP(0) WITH TIME ZONE DEFAULT NULL,
                CHECK (parent_id <> id)
            )
            SQL);
        $this->addSql('CREATE UNIQUE INDEX documents_slug ON documents (slug)');
        $this->addSql('CREATE INDEX documents_siblings ON documents (parent_id, position, id)');
        $this->addSql("CREATE TABLE tags (code VARCHAR(40) PRIMARY KEY CHECK (code ~ '^[a-z0-9]+(-[a-z0-9]+)*$'))");
        $this->addSql(<<<'SQL'
            CREATE TABLE document_tags (
                document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
                tag_code VARCHAR(40) NOT NULL REFERENCES tags(code) ON DELETE RESTRICT,
                PRIMARY KEY (document_id, tag_code)
            )
            SQL);
        $this->addSql('CREATE INDEX IDX_C80818B5C33F7837 ON document_tags (document_id)');
        $this->addSql('CREATE INDEX IDX_C80818B5991A8F2E ON document_tags (tag_code)');
        $this->addSql(<<<'SQL'
            CREATE TABLE document_revisions (
                document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
                version INT NOT NULL CHECK (version > 0),
                parent_id UUID DEFAULT NULL,
                slug VARCHAR(120) NOT NULL,
                title VARCHAR(200) NOT NULL,
                body TEXT NOT NULL,
                type VARCHAR(32) NOT NULL,
                status VARCHAR(16) NOT NULL,
                tags JSONB NOT NULL CHECK (jsonb_typeof(tags) = 'array'),
                archived BOOLEAN NOT NULL,
                created_at TIMESTAMP(0) WITH TIME ZONE NOT NULL,
                PRIMARY KEY (document_id, version)
            )
            SQL);
        $this->addSql('CREATE INDEX IDX_9B890A24C33F7837 ON document_revisions (document_id)');
    }

    public function down(Schema $schema): void
    {
        $this->throwIrreversibleMigrationException('Dropping documents would destroy their only history.');
    }
}
