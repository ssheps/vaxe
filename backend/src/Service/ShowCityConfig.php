<?php

declare(strict_types=1);

namespace App\Service;

use App\Dto\CityConfig;
use App\Exception\CityNotFound;
use App\Service\Events\EventRules;
use Psr\Clock\ClockInterface;

final readonly class ShowCityConfig
{
    public function __construct(private CityConfigCache $configs, private ClockInterface $clock)
    {
    }

    /**
     * @param 'ru'|'en'|'vi' $locale
     *
     * @throws CityNotFound
     */
    public function __invoke(string $city, string $locale): CityConfig
    {
        $found = $this->configs->find($city) ?? throw new CityNotFound();
        $config = $found['config'];
        if ($config === null) {
            return new CityConfig($found['version'], null, [], ['morning' => [], 'evening' => [], 'night' => []], [], [], EventRules::limits(), $found['bounds']);
        }
        // The season follows the calendar of the city, not of the server.
        $month = (int) $this->clock->now()->setTimezone(new \DateTimeZone($found['timeZone']))->format('n');
        $templates = [];
        foreach ($config['templates'] as $template) {
            if (in_array($month, $template['months'], true)) {
                $templates[] = [
                    'code' => $template['code'],
                    'icon' => $template['icon'],
                    'time' => $template['time'],
                    'light' => $template['light'],
                    'label' => $template['label'][$locale],
                    'title' => $template['title'][$locale],
                    'phrases' => array_column($template['phrases'], $locale),
                ];
            }
        }
        $codes = array_column($templates, 'code');
        $inSeason = static fn (array $order): array => array_values(array_intersect($order, $codes));
        $point = static fn (array $place): array => ['name' => $place['name'][$locale], 'lat' => $place['lat'], 'lng' => $place['lng']];

        return new CityConfig(
            $found['version'],
            $config['scene'],
            $templates,
            [
                'morning' => $inSeason($config['order']['morning']),
                'evening' => $inSeason($config['order']['evening']),
                'night' => $inSeason($config['order']['night']),
            ],
            array_map($point, $config['places']),
            array_map($point, $config['areas'] ?? []),
            EventRules::limits(),
            $found['bounds'],
        );
    }
}
