<?php

declare(strict_types=1);

// Curated GeoNames candidates, CC BY 4.0. See docs/specs/zero-locations/geography.md.
use App\Kernel;
use Symfony\Component\Dotenv\Dotenv;
use Symfony\Component\Intl\Countries;

require dirname(__DIR__).'/vendor/autoload.php';
(new Dotenv())->bootEnv(dirname(__DIR__).'/.env');
$kernel = new Kernel($_SERVER['APP_ENV'], false);
$kernel->boot();
$db = $kernel->getContainer()->get('doctrine')->getConnection();
$cities = json_decode(file_get_contents(dirname(__DIR__).'/resources/cities.json'), true, flags: JSON_THROW_ON_ERROR);
$apply = array_slice($argv, 1) === ['--apply'];
$db->transactional(static function ($db) use ($cities, $apply): void {
    $db->executeStatement('SELECT pg_advisory_xact_lock(74001)');
    foreach ($cities as $city) {
        $iso = $city['country'];
        $tz = $city['timeZone'];
        if (!Countries::exists($iso) || ($tz && !in_array($tz, DateTimeZone::listIdentifiers(), true))) {
            throw new RuntimeException('Invalid directory record');
        }
        $match = $db->fetchAllAssociative('SELECT slug, country_code, geoname_id FROM localities WHERE slug=? OR geoname_id=?', [$city['slug'], $city['geonameId']]);
        if ($match && (count($match) !== 1 || $match[0]['slug'] !== $city['slug']
            || $match[0]['country_code'] !== $iso || (int) $match[0]['geoname_id'] !== $city['geonameId'])) {
            throw new RuntimeException('Conflicting city identity: '.$city['slug']);
        }
        printf("%s %s %s\n", $iso, $city['slug'], $match ? 'unchanged' : ($tz ? 'new' : 'new, timezone under review'));
        if ($apply && !$match) {
            $db->executeStatement('INSERT INTO countries(code,name_ru,name_en) VALUES (?,?,?) ON CONFLICT DO NOTHING',
                [$iso, Countries::getName($iso, 'ru'), Countries::getName($iso, 'en')]);
            $db->insert('localities', [
                'country_code' => $iso, 'slug' => $city['slug'], 'geoname_id' => $city['geonameId'],
                'time_zone' => $tz, 'name_ru' => $city['nameRu'], 'name_en' => $city['nameEn'],
            ]);
        }
    }
});
echo $apply ? "Applied\n" : "Dry run. Pass --apply to import.\n";
