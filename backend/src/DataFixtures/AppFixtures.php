<?php

declare(strict_types=1);

namespace App\DataFixtures;

use App\Entity\Country;
use App\Entity\Locality;
use Doctrine\ORM\EntityManagerInterface;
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

        foreach ([
            'coffee' => 'Кофе',
            'food' => 'Еда',
            'sport' => 'Спорт',
            'walks' => 'Прогулки',
            'beach' => 'Пляж',
        ] as $code => $label) {
            $manager->persist($manager->find(Tag::class, $code) ?? new Tag($code, $label));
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
    }
}
