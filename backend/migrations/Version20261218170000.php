<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261218170000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Add editorial translations without changing original notes';
    }

    public function up(Schema $schema): void
    {
        $this->addSql(<<<'SQL'
            CREATE TABLE note_translations (
                note_id VARCHAR(64) NOT NULL REFERENCES notes (id) ON DELETE CASCADE,
                locale VARCHAR(2) NOT NULL CHECK (locale ~ '^[a-z]{2}$' AND locale <> 'ru'),
                title VARCHAR(255) NOT NULL CHECK (btrim(title) <> ''),
                idea VARCHAR(255) NOT NULL CHECK (btrim(idea) <> ''),
                paragraphs JSONB NOT NULL CHECK (
                    jsonb_typeof(paragraphs) = 'array' AND jsonb_array_length(paragraphs) > 0
                    AND NOT jsonb_path_exists(paragraphs, '$[*] ? (@.type() != "string" || @ like_regex "^\\s*$")')
                ),
                PRIMARY KEY (note_id, locale)
            )
            SQL);
        $this->addSql('CREATE INDEX translation_note ON note_translations (note_id)');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE note_translations');
    }
}
