<?php

declare(strict_types=1);

namespace App\DataFixtures;

use App\Entity\Country;
use App\Entity\Locality;
use App\Entity\Locale;
use Doctrine\ORM\EntityManagerInterface;
use App\Entity\Note;
use App\Entity\NoteTranslation;
use App\Entity\Tag;
use Doctrine\Bundle\FixturesBundle\Fixture;
use Doctrine\Persistence\ObjectManager;

final class AppFixtures extends Fixture
{
    public function load(ObjectManager $manager): void
    {
        if (!$manager instanceof EntityManagerInterface) {
            throw new \LogicException('Expected Doctrine ORM.');
        }
        $ru = $manager->getReference(Locale::class, 'ru') ?? throw new \LogicException('Missing locale');
        $country = $manager->find(Country::class, 'VN') ?? new Country('VN', 'Вьетнам', 'Vietnam', true);
        $manager->persist($country);
        $city = $manager->getRepository(Locality::class)->findOneBy(['slug' => 'nha-trang'])
            ?? new Locality($country, 'nha-trang', 'Нячанг', 'Nha Trang', true, isListed: true, timeZone: 'Asia/Ho_Chi_Minh', geonameId: 1572151, coverTemplate: 'A01');
        if ($city->country->code !== $country->code) {
            throw new \LogicException('The demo locality slug is already used in another country.');
        }
        $manager->persist($city);

        $danang = $manager->getRepository(Locality::class)->findOneBy(['slug' => 'da-nang'])
            ?? new Locality($country, 'da-nang', 'Дананг', 'Da Nang', true, isListed: true, timeZone: 'Asia/Ho_Chi_Minh', geonameId: 1583992, coverTemplate: 'A01');
        $manager->persist($danang);

        $tags = [];
        foreach ([
            'coffee' => 'Кофе',
            'food' => 'Еда',
            'sport' => 'Спорт',
            'walks' => 'Прогулки',
            'beach' => 'Пляж',
        ] as $code => $label) {
            $tags[$code] = $manager->find(Tag::class, $code) ?? new Tag($code, $label);
            $manager->persist($tags[$code]);
        }

        if (!$manager->find(Note::class, 'coffee')) {
            $manager->persist(new Note(
                id: 'coffee',
                locality: $city,
                originalLocale: $ru,
                position: 1,
                illustration: 'coffee',
                title: 'Кофе, лёд и много сгущёнки',
                idea: 'Знакомимся за вьетнамским кофе',
                paragraphs: [
                    'Если твой обычный заказ — «мне просто чёрный», во Вьетнаме есть повод свернуть с привычного маршрута. Попробуй cà phê sữa đá. На дне стакана прячется сгущёнка, сверху — крепкий кофе и лёд.',
                    'В первый раз можно устроить маленький эксперимент. Сделай глоток, перемешай всё длинной ложкой и попробуй ещё раз. Будто заказал два разных напитка.',
                    'А где в Нячанге ты бы взял второй стакан?',
                ],
                tags: [$tags['coffee'], $tags['food']],
            ));
        }

        if (!$manager->find(Note::class, 'ping')) {
            $manager->persist(new Note(
                id: 'ping',
                locality: $city,
                originalLocale: $ru,
                position: 2,
                illustration: 'ping',
                title: 'Пинг‑понг у моря. Кто за?',
                idea: 'Ищем стол и играем в пинг-понг',
                paragraphs: [
                    'Две ракетки в чемодане занимают меньше места, чем запасные кеды. С поиском стола и соперника обычно чуть сложнее.',
                    'Предлагаем такой план. Один приносит ракетки, второй берёт запас мячиков, третий знает, где есть стол. После каждой партии до одиннадцати меняемся местами.',
                    'Если мяч унесёт морским ветром, засчитываем очко Нячангу.',
                ],
                tags: [$tags['sport']],
            ));
        }

        if (!$manager->find(Note::class, 'scooter')) {
            $manager->persist(new Note(
                id: 'scooter',
                locality: $city,
                originalLocale: $ru,
                position: 3,
                illustration: 'scooter',
                title: 'Один день без байка',
                idea: 'Прогулка по набережной без байков',
                paragraphs: [
                    'Дай байку выходной. Начни у розовой башни на площади 2 Апреля и иди вдоль моря на север. Без цели пройти десять тысяч шагов и без списка мест, которые обязательно нужно увидеть.',
                    'Договоритесь, что каждый выбирает по одной остановке. Это может быть тележка с фруктами, тень под деревом или просто место, где хорошо слышно волны.',
                    'На обратном пути поменяйтесь ролями. Теперь маршрут выбирает тот, кто всю дорогу фотографировал.',
                ],
                tags: [$tags['walks'], $tags['beach']],
            ));
        }

        $manager->flush();

        // Only the first upgrade of the known demo, never override an operator decision.
        $db = $manager->getConnection();
        $db->transactional(static function (\Doctrine\DBAL\Connection $db): void {
            $db->executeStatement("SET LOCAL vaxe.reason='Initial dev fixtures'");
            $db->executeStatement("UPDATE countries SET is_supported=true WHERE code='VN' AND support_version=0 AND NOT is_supported");
            $db->executeStatement("UPDATE localities SET is_supported=true,is_listed=true WHERE country_code='VN' AND slug IN ('nha-trang','da-nang') AND support_version=0 AND NOT is_supported");
        });
        $manager->getConnection()->executeStatement(<<<'SQL'
            INSERT INTO locality_areas (locality_id, revision, source, license, reviewer, approved_at, active, shape)
            SELECT id, 1, 'dev/test rectangles', 'synthetic', 'fixture', now(), true, ST_Multi(
                CASE slug WHEN 'nha-trang' THEN ST_MakeEnvelope(109.17,12.22,109.22,12.27,4326)
                          ELSE ST_MakeEnvelope(108.20,16.04,108.25,16.09,4326) END)
            FROM localities l WHERE country_code='VN' AND slug IN ('nha-trang','da-nang')
                AND NOT EXISTS (SELECT FROM locality_areas WHERE locality_id=l.id)
            ON CONFLICT DO NOTHING
            SQL);

        foreach (EditorialTranslations::NOTES as $id => $versions) {
            $note = $manager->find(Note::class, $id);
            if (!$note || $note->locality !== $city) {
                throw new \LogicException('Unexpected demo note.');
            }
            foreach ($versions as $locale => [$title, $idea, $paragraphs]) {
                if (!$manager->find(NoteTranslation::class, ['note' => $note, 'locale' => $locale])) {
                    $manager->persist(new NoteTranslation($note, $manager->getReference(Locale::class, $locale) ?? throw new \LogicException('Missing locale'), $title, $idea, $paragraphs));
                }
            }
        }
        $manager->flush();
    }
}
