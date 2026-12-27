<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261223170000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'One ready config per city: scene, event templates and places';
    }

    public function up(Schema $schema): void
    {
        $this->addSql(<<<'SQL'
            CREATE TABLE city_configs (
                locality_id INT PRIMARY KEY REFERENCES localities(id),
                config JSONB NOT NULL CHECK (jsonb_typeof(config)='object'),
                version INT NOT NULL DEFAULT 1 CHECK (version > 0),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
            )
            SQL);
    }

    public function down(Schema $schema): void
    {
        // Rebuilt from resources/city-configs by vaxe:city-config:import.
        $this->addSql('DROP TABLE city_configs');
    }
}
