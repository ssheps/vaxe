<?php

declare(strict_types=1);

namespace App\Service\Events;

use App\Dto\Events\CityEvents;
use App\Dto\Events\EventCard;
use App\Dto\Events\EventPost;
use App\Exception\RequestDenied;
use Psr\Clock\ClockInterface;

/**
 * The only place that decides what a person sees. Guests: text, time, a rough area and numbers.
 * Signed in: names and comments. Those who go: the exact place and how to find the author.
 *
 * @phpstan-import-type EventRow from EventStore
 */
final readonly class ShowEvents
{
    private const string YOURS_SINCE = '-14 days';

    public function __construct(
        private EventStore $events,
        private ParticipantStore $participants,
        private TalkStore $talk,
        private CityAreas $areas,
        private ClockInterface $clock,
    ) {
    }

    /** @param 'ru'|'en'|'vi' $locale */
    public function city(string $city, string $locale, ?string $viewerId): CityEvents
    {
        $this->areas->city($city);
        $now = $this->clock->now();
        $yours = $viewerId === null ? [] : array_filter(
            $this->events->started($city, $viewerId, $locale, $now->modify(self::YOURS_SINCE), $now),
            fn (array $event): bool => $this->phase($event) === 'running' || ($event['authorId'] !== $viewerId && $event['met'] === null),
        );

        return new CityEvents(
            array_map(fn (array $event): EventCard => $this->card($event, $locale, $viewerId), $this->events->upcoming($city, $viewerId, $locale, $now)),
            array_values(array_map(fn (array $event): EventCard => $this->card($event, $locale, $viewerId), $yours)),
        );
    }

    /** @param 'ru'|'en'|'vi' $locale */
    public function one(string $id, string $locale, ?string $viewerId): EventPost
    {
        $event = $this->visible($id, $locale, $viewerId);
        $mine = $event['authorId'] === $viewerId;
        $going = $event['joined'] === 'going';
        $phase = $this->phase($event);
        $inside = $mine || $going;
        // A newcomer learns who is coming in exchange for telling how to be found.
        $asksHow = $mine && $event['howKind'] === null && $event['going'] > 0 && $event['status'] === 'published' && $phase !== 'past';
        $namesHidden = $viewerId === null || ($asksHow && $event['authorMeetings'] === 0);

        return new EventPost(
            $this->card($event, $locale, $viewerId),
            ['slug' => $event['citySlug'], 'name' => $event['cityName']],
            $event['about'],
            ['name' => $event['authorName'], 'meetings' => $event['authorMeetings']],
            [
                'name' => $inside ? $event['place'] : null,
                'lat' => $inside ? $event['lat'] : null,
                'lng' => $inside ? $event['lng'] : null,
                'areaLat' => $event['areaLat'],
                'areaLng' => $event['areaLng'],
            ],
            $inside && $phase !== 'past' && $event['howKind'] !== null ? [
                'kind' => $event['howKind'],
                'value' => $event['howValue'],
                'photo' => $event['howPhotoId'] === null ? null : $this->photo($event['howPhotoId']),
            ] : null,
            $namesHidden ? null : array_map(static fn (array $person): string => (string) $person['name'], $this->participants->people($id, 'going')),
            $mine && $event['approve'] ? array_map(
                static fn (array $person): array => ['id' => $person['id'], 'name' => (string) $person['name']],
                $this->participants->people($id, 'asked'),
            ) : null,
            $viewerId === null ? null : array_map(static fn (array $comment): array => [
                'id' => $comment['id'],
                'name' => (string) $comment['name'],
                'mine' => $comment['authorId'] === $viewerId,
                'text' => $comment['text'],
                'at' => $comment['at'],
            ], $this->talk->comments($id)),
            !$mine && $event['status'] === 'published' && $phase === 'upcoming' && in_array($event['joined'], [null, 'left'], true),
            $asksHow,
            $going && $phase === 'past' && $event['met'] === null,
            $event['met'],
        );
    }

    /**
     * @return EventRow
     *
     * @throws RequestDenied
     */
    public function visible(string $id, string $locale, ?string $viewerId): array
    {
        $event = $this->events->find($id, $viewerId, $locale);
        // An unpublished event does not exist for others.
        if ($event === null || (in_array($event['status'], ['review', 'rejected'], true) && $event['authorId'] !== $viewerId)) {
            throw new RequestDenied('event_not_found', 404);
        }

        return $event;
    }

    /**
     * @param EventRow $event
     *
     * @return 'upcoming'|'running'|'past'
     */
    public function phase(array $event): string
    {
        return EventRules::phase($event['startsAt'], $this->clock->now()->getTimestamp());
    }

    /**
     * @param EventRow $event
     * @param 'ru'|'en'|'vi' $locale
     */
    private function card(array $event, string $locale, ?string $viewerId): EventCard
    {
        $mine = $event['authorId'] === $viewerId;

        return new EventCard(
            $event['id'],
            $event['kind'],
            $event['title'],
            $event['date'],
            $event['time'],
            $this->phase($event),
            $event['status'],
            $this->areas->name($event['citySlug'], $event['areaCode'], $locale) ?? $event['cityName'],
            $event['picture'],
            // Others wait for the check of the photo and see the ready picture meanwhile.
            $event['photoId'] !== null && ($event['photoApproved'] || $mine) ? $this->photo($event['photoId']) : null,
            $event['going'],
            $event['comments'],
            $event['likes'],
            $event['approve'],
            $mine,
            $event['joined'] === 'left' ? null : $event['joined'],
            $event['liked'],
        );
    }

    private function photo(string $id): string
    {
        return '/api/v2/photos/'.$id;
    }
}
