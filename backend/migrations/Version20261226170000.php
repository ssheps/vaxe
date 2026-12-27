<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261226170000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Streets, houses and places of a city from OpenStreetMap: the search and the names of points';
    }

    public function up(Schema $schema): void
    {
        $this->addSql(<<<'SQL'
            CREATE TABLE city_places (
                id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                locality_id INT NOT NULL REFERENCES localities(id) ON DELETE CASCADE,
                kind VARCHAR(6) NOT NULL CHECK (kind IN ('street','house','place')),
                name VARCHAR(120) NOT NULL CHECK (btrim(name) <> ''),
                name_ru VARCHAR(120),
                name_en VARCHAR(120),
                -- The street of a house, the address of a place.
                address VARCHAR(160),
                house INT CHECK (house >= 0),
                -- Words without marks: "title" is the name, "search" is everything a person may type.
                title TEXT NOT NULL,
                search TEXT NOT NULL,
                point GEOMETRY(Point,4326) NOT NULL,
                shape GEOMETRY(Geometry,4326) NOT NULL,
                CHECK (kind <> 'house' OR address IS NOT NULL)
            )
            SQL);
        $this->addSql('CREATE INDEX city_places_city ON city_places(locality_id, kind)');
        $this->addSql('CREATE INDEX city_places_shape ON city_places USING GIST(shape)');
    }

    public function down(Schema $schema): void
    {
        // Loaded again from resources/city-places by vaxe:city-places:import.
        $this->addSql('DROP TABLE city_places');
    }
}
