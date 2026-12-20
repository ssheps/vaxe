<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261220110500 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Backfill only recognised legacy records. Stop on an unreviewed mapping.';
    }

    public function up(Schema $schema): void
    {
        $this->addSql("INSERT INTO locales (code) VALUES ('ru'),('en'),('vi') ON CONFLICT DO NOTHING");
        $this->addSql("UPDATE countries SET name_ru = name, name_en = 'Vietnam' WHERE code = 'VN' AND name = 'Вьетнам' AND name_ru IS NULL AND name_en IS NULL");
        $this->addSql(<<<'SQL'
            UPDATE localities SET name_ru=name, name_en='Nha Trang', geoname_id=1572151,
                time_zone='Asia/Ho_Chi_Minh', cover_template='A01'
            WHERE slug='nha-trang' AND name='Нячанг' AND country_code='VN' AND name_ru IS NULL AND name_en IS NULL
            SQL);
        $this->addSql(<<<'SQL'
            UPDATE notes SET original_locale='ru' WHERE original_locale IS NULL
                AND locality_id IN (SELECT id FROM localities WHERE slug='nha-trang' AND country_code='VN')
                AND id IN ('coffee','ping','scooter')
            SQL);
        $this->addSql(<<<'SQL'
            DO $$ BEGIN
            IF EXISTS (SELECT FROM countries WHERE name_ru IS NULL OR name_en IS NULL)
                OR EXISTS (SELECT FROM localities WHERE name_ru IS NULL OR name_en IS NULL)
                OR EXISTS (SELECT FROM notes WHERE original_locale IS NULL)
            THEN RAISE EXCEPTION 'Review unmapped geographic names or article languages before continuing';
            END IF;
            END $$
            SQL);
    }

    public function down(Schema $schema): void
    {
        $this->throwIrreversibleMigrationException();
    }
}
