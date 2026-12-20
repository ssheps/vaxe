<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261220111000 extends AbstractMigration
{
    public function up(Schema $schema): void
    {
        $this->addSql("SET LOCAL lock_timeout = '5s'");
        foreach (['countries','localities'] as $table) {
            $this->addSql("ALTER TABLE $table ALTER name_ru SET NOT NULL, ALTER name_en SET NOT NULL, ALTER name DROP NOT NULL");
        }
        $this->addSql('ALTER TABLE notes ALTER original_locale SET NOT NULL');
        $this->addSql(<<<'SQL'
            ALTER TABLE note_translations DROP CONSTRAINT note_translations_locale_check,
                ADD FOREIGN KEY (locale) REFERENCES locales(code)
            SQL);
        $this->addSql(<<<'SQL'
            CREATE FUNCTION enforce_note_locale() RETURNS trigger LANGUAGE plpgsql AS $$
            BEGIN
                IF TG_TABLE_NAME = 'notes' THEN
                    IF OLD.original_locale IS DISTINCT FROM NEW.original_locale THEN
                        RAISE EXCEPTION 'Immutable original language' USING ERRCODE='23514';
                    END IF;
                ELSIF NEW.locale = (SELECT original_locale FROM notes WHERE id=NEW.note_id FOR KEY SHARE) THEN
                    RAISE EXCEPTION 'Duplicate original language' USING ERRCODE='23514';
                END IF;
                RETURN NEW;
            END $$
            SQL);
        $this->addSql('CREATE TRIGGER immutable_original BEFORE UPDATE OF original_locale ON notes FOR EACH ROW EXECUTE FUNCTION enforce_note_locale()');
        $this->addSql('CREATE TRIGGER different_translation BEFORE INSERT OR UPDATE ON note_translations FOR EACH ROW EXECUTE FUNCTION enforce_note_locale()');
        $this->addSql(<<<'SQL'
            CREATE FUNCTION check_availability() RETURNS trigger LANGUAGE plpgsql AS $$
            DECLARE
                previous_flags jsonb;
                next_flags jsonb;
                why text;
            BEGIN
                previous_flags := jsonb_build_array(OLD.is_supported,to_jsonb(OLD)->'is_listed');
                next_flags := jsonb_build_array(NEW.is_supported,to_jsonb(NEW)->'is_listed');
                NEW.support_version := OLD.support_version;
                IF previous_flags = next_flags THEN RETURN NEW; END IF;
                why := NULLIF(btrim(current_setting('vaxe.reason', true)), '');
                IF why IS NULL THEN RAISE EXCEPTION 'SET LOCAL vaxe.reason before editing support'; END IF;
                NEW.support_version := OLD.support_version + 1;
                INSERT INTO support_audit(actor, reason, country_code, locality_id, previous, current_flags)
                    VALUES (session_user, why, to_jsonb(OLD)->>'code', (to_jsonb(OLD)->>'id')::int, previous_flags, next_flags);
                RETURN NEW;
            END $$
            SQL);
        foreach (['countries','localities'] as $table) {
            $this->addSql("CREATE TRIGGER audit_support BEFORE UPDATE ON $table FOR EACH ROW EXECUTE FUNCTION check_availability()");
        }
    }

    public function down(Schema $schema): void
    {
        $this->throwIrreversibleMigrationException();
    }
}
