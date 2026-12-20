<?php

declare(strict_types=1);

namespace App\Service;

use App\Dto\GenerationRequest;
use Symfony\Component\Clock\ClockInterface;

final readonly class EditorialEvent
{
    public function __construct(private RequestCityGeneration $generate, private ClockInterface $clock)
    {
    }

    /** @return array<string,mixed> */
    public function __invoke(string $key, string $payload): array
    {
        if (strlen($payload) > 8192) {
            throw new \InvalidArgumentException('oversize');
        }
        $event = json_decode($payload, true, 8, JSON_THROW_ON_ERROR);
        if (!is_array($event)) {
            throw new \InvalidArgumentException('invalid_event');
        }
        $fields = ['cityId','eventId','kind','occurredAt','schemaVersion','briefVersion','countrySupportVersion','citySupportVersion'];
        $articles = ($event['kind'] ?? null) === 'articles';
        if ($articles) {
            array_push($fields, 'locale', 'count');
        }
        if (count($event) !== count($fields) || array_diff($fields, array_keys($event))
            || $event['schemaVersion'] !== 1 || !is_string($event['kind'])
            || !is_string($event['eventId']) || !preg_match('/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/D', $event['eventId'])
            || !is_string($event['occurredAt']) || !preg_match('/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/D', $event['occurredAt'])
            || ($articles && (!is_string($event['locale']) || !is_int($event['count'])))) {
            throw new \InvalidArgumentException('invalid_event');
        }
        foreach (['cityId','briefVersion','countrySupportVersion','citySupportVersion'] as $name) {
            if (!is_int($event[$name]) || $event[$name] < 0) {
                throw new \InvalidArgumentException('invalid_version');
            }
        }
        $instant = strtotime($event['occurredAt']);
        $age = $this->clock->now()->getTimestamp() - (int) $instant;
        if (!$instant || gmdate('Y-m-d\TH:i:s\Z', $instant) !== $event['occurredAt']
            || $age < -30 || $age > 86400 || (string) $event['cityId'] !== $key) {
            throw new \InvalidArgumentException('invalid_envelope');
        }

        return ($this->generate)(new GenerationRequest(
            $event['kind'], [$event['cityId']], null, $event['locale'] ?? null, $event['count'] ?? 1,
            false, $event['eventId'], $event['briefVersion'], $event['countrySupportVersion'], $event['citySupportVersion'],
        ));
    }
}
