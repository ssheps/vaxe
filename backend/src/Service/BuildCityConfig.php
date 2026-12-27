<?php

declare(strict_types=1);

namespace App\Service;

use App\Exception\InvalidCityConfig;

/**
 * Joins the common templates with one city file. The database keeps the result as is,
 * so every mistake of an editor has to stop here.
 *
 * @phpstan-type Text array{ru: string, en: string, vi: string}
 * @phpstan-type Template array{code: string, icon: string, time: string, light: bool, months: list<int>, label: Text, title: Text, phrases: list<Text>}
 * @phpstan-type Order array{morning: list<string>, evening: list<string>, night: list<string>}
 * @phpstan-type Place array{name: Text, lat: float, lng: float}
 * @phpstan-type Area array{code: string, name: Text, lat: float, lng: float}
 * @phpstan-type Config array{scene: string|null, templates: list<Template>, order: Order, places: list<Place>, areas?: list<Area>, custom: array<array-key, mixed>}
 */
final readonly class BuildCityConfig
{
    /** Drawn by the web client: features/city/city-hero.tsx and idea-rail.tsx. */
    private const array SCENES = ['da-nang'];
    private const array ICONS = ['sit', 'games', 'coffee', 'dawn', 'yoga', 'sup'];
    private const int EVERY_MONTH = 12;

    /**
     * @param array<array-key, mixed> $common
     * @param array<array-key, mixed> $city
     *
     * @return Config
     */
    public function __invoke(array $common, array $city): array
    {
        $this->keys($common, ['templates', 'order'], 'common');
        $this->keys($city, ['scene', 'templates', 'order', 'places', 'areas', 'custom'], 'city');
        $scene = $city['scene'] ?? null;
        if ($scene !== null && !in_array($scene, self::SCENES, true)) {
            throw new InvalidCityConfig('scene: unknown');
        }
        $shared = $this->map($common['templates'] ?? null, 'common.templates');
        $templates = [];
        foreach ($this->map($city['templates'] ?? null, 'templates') as $code => $changes) {
            $at = 'templates.'.$code;
            // A city may adjust a common template or bring its own.
            $templates[] = $this->template(
                (string) $code,
                array_replace($this->map($shared[$code] ?? [], $at), $this->map($changes, $at)),
                $at,
            );
        }
        $places = [];
        foreach ($this->items($city['places'] ?? null, 'places') as $i => $place) {
            $places[] = $this->place($this->map($place, 'places.'.$i), 'places.'.$i);
        }
        $areas = [];
        foreach ($this->map($city['areas'] ?? [], 'areas') as $code => $area) {
            if (!is_string($code) || !preg_match('/^[a-z-]{1,40}$/D', $code)) {
                throw new InvalidCityConfig('areas: invalid code');
            }
            $areas[] = ['code' => $code] + $this->place($this->map($area, 'areas.'.$code), 'areas.'.$code);
        }

        return [
            'scene' => $scene,
            'templates' => $templates,
            'order' => $this->order(
                $this->map($city['order'] ?? $common['order'] ?? null, 'order'),
                array_column($templates, 'code'),
            ),
            'places' => $places,
            'areas' => $areas,
            'custom' => $this->map($city['custom'] ?? [], 'custom'),
        ];
    }

    /**
     * @param array<array-key, mixed> $raw
     *
     * @return Template
     */
    private function template(string $code, array $raw, string $at): array
    {
        $this->keys($raw, ['icon', 'time', 'light', 'months', 'label', 'title', 'phrases'], $at);
        // "own" is the guest's blank card, the client always adds it itself.
        if (!preg_match('/^[a-z0-9]+(-[a-z0-9]+)*$/D', $code) || strlen($code) > 40 || $code === 'own') {
            throw new InvalidCityConfig($at.': invalid code');
        }
        $icon = $raw['icon'] ?? null;
        if (!is_string($icon) || !in_array($icon, self::ICONS, true)) {
            throw new InvalidCityConfig($at.'.icon: unknown');
        }
        $time = $raw['time'] ?? null;
        if (!is_string($time) || !preg_match('/^(?:dawn|(?:[01]\d|2[0-3]):[0-5]\d)$/D', $time)) {
            throw new InvalidCityConfig($at.'.time: expected HH:MM or dawn');
        }
        $light = $raw['light'] ?? null;
        if (!is_bool($light)) {
            throw new InvalidCityConfig($at.'.light: expected true or false');
        }
        $months = [];
        foreach ($this->items($raw['months'] ?? range(1, self::EVERY_MONTH), $at.'.months') as $month) {
            if (!is_int($month) || $month < 1 || $month > self::EVERY_MONTH || in_array($month, $months, true)) {
                throw new InvalidCityConfig($at.'.months: expected different numbers from 1 to 12');
            }
            $months[] = $month;
        }
        if (!$months) {
            throw new InvalidCityConfig($at.'.months: empty');
        }
        $phrases = [];
        foreach ($this->items($raw['phrases'] ?? null, $at.'.phrases') as $i => $phrase) {
            $phrases[] = $this->text($phrase, 60, $at.'.phrases.'.$i);
        }

        return [
            'code' => $code,
            'icon' => $icon,
            'time' => $time,
            'light' => $light,
            'months' => $months,
            'label' => $this->text($raw['label'] ?? null, 40, $at.'.label'),
            // The same limit as the title field of the event form.
            'title' => $this->text($raw['title'] ?? null, 70, $at.'.title'),
            'phrases' => $phrases,
        ];
    }

    /**
     * @param array<array-key, mixed> $raw
     *
     * @return Place
     */
    private function place(array $raw, string $at): array
    {
        $this->keys($raw, ['name', 'lat', 'lng'], $at);
        $lat = $raw['lat'] ?? null;
        $lng = $raw['lng'] ?? null;
        if ((!is_float($lat) && !is_int($lat)) || abs($lat) > 90 || (!is_float($lng) && !is_int($lng)) || abs($lng) > 180) {
            throw new InvalidCityConfig($at.': invalid coordinates');
        }

        return ['name' => $this->text($raw['name'] ?? null, 80, $at.'.name'), 'lat' => (float) $lat, 'lng' => (float) $lng];
    }

    /**
     * @param array<array-key, mixed> $raw
     * @param list<string> $codes
     *
     * @return Order
     */
    private function order(array $raw, array $codes): array
    {
        $this->keys($raw, ['morning', 'evening', 'night'], 'order');
        $part = function (string $name) use ($raw, $codes): array {
            // The common order also lists templates this city does not have.
            $found = array_values(array_intersect(
                array_filter($this->items($raw[$name] ?? null, 'order.'.$name), is_string(...)),
                $codes,
            ));
            if (count($found) !== count(array_unique($found)) || array_diff($codes, $found)) {
                throw new InvalidCityConfig('order.'.$name.': every template has to be listed once');
            }

            return $found;
        };

        return ['morning' => $part('morning'), 'evening' => $part('evening'), 'night' => $part('night')];
    }

    /** @return Text */
    private function text(mixed $raw, int $limit, string $at): array
    {
        $raw = $this->map($raw, $at);
        $this->keys($raw, ['ru', 'en', 'vi'], $at);
        $in = static function (string $locale) use ($raw, $limit, $at): string {
            $value = $raw[$locale] ?? null;
            if (!is_string($value) || trim($value) === '' || mb_strlen($value) > $limit) {
                throw new InvalidCityConfig($at.'.'.$locale.': expected 1 to '.$limit.' characters');
            }

            return $value;
        };

        return ['ru' => $in('ru'), 'en' => $in('en'), 'vi' => $in('vi')];
    }

    /**
     * A typo in a key must not silently drop a setting.
     *
     * @param array<array-key, mixed> $raw
     * @param list<string> $known
     */
    private function keys(array $raw, array $known, string $at): void
    {
        $extra = array_diff(array_keys($raw), $known);
        if ($extra) {
            throw new InvalidCityConfig($at.': unknown key '.reset($extra));
        }
    }

    /** @return array<array-key, mixed> */
    private function map(mixed $raw, string $at): array
    {
        return is_array($raw) ? $raw : throw new InvalidCityConfig($at.': expected an object');
    }

    /** @return list<mixed> */
    private function items(mixed $raw, string $at): array
    {
        return is_array($raw) && array_is_list($raw) ? $raw : throw new InvalidCityConfig($at.': expected a list');
    }
}
