<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261220150000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Email requests to be told when a city has something to offer, and the preparation they start';
    }

    public function up(Schema $schema): void
    {
        $this->addSql(<<<'SQL'
            CREATE TABLE city_requests (
                id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                locality_id INT NOT NULL REFERENCES localities(id),
                email VARCHAR(254) NOT NULL CHECK (email = lower(btrim(email)) AND email <> ''),
                locale VARCHAR(2) NOT NULL REFERENCES locales(code),
                created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                UNIQUE (locality_id, email)
            )
            SQL);
        $this->addSql(<<<'SQL'
            CREATE TABLE city_preparations (
                locality_id INT PRIMARY KEY REFERENCES localities(id),
                batch_id UUID NOT NULL REFERENCES generation_batches(id),
                created_at TIMESTAMPTZ NOT NULL DEFAULT now()
            )
            SQL);
    }

    public function down(Schema $schema): void
    {
        $this->throwIrreversibleMigrationException('Preserve the addresses people left.');
    }
}
