<?php

declare(strict_types=1);

namespace App\Service\Events;

/**
 * @phpstan-type EventRow array{
 *     id: string, citySlug: string, cityName: string, authorId: string, authorName: string|null, authorEmail: string, authorLocale: string, authorMeetings: int,
 *     kind: string, title: string, about: string, date: string, time: string, startsAt: int,
 *     place: string, lat: float|null, lng: float|null, areaCode: string|null, areaLat: float|null, areaLng: float|null,
 *     picture: string, photoId: string|null, photoApproved: bool, approve: bool, status: 'review'|'published'|'rejected'|'cancelled',
 *     howKind: string|null, howValue: string|null, howPhotoId: string|null,
 *     going: int, comments: int, likes: int, joined: 'going'|'asked'|'declined'|'left'|null, met: bool|null, liked: bool
 * }
 * @phpstan-type NewEvent array{
 *     id: string, requestId: string, authorId: string, city: string, kind: string, title: string, about: string,
 *     date: string, time: string, timeZone: string, startsAt: \DateTimeImmutable, place: string,
 *     lat: float|null, lng: float|null, areaCode: string|null, areaLat: float|null, areaLng: float|null,
 *     picture: string, photoId: string|null, approve: bool
 * }
 * @phpstan-type Person array{id: string, name: string|null, email: string, locale: string}
 */
interface EventStore
{
    /** @return EventRow|null */
    public function find(string $id, ?string $viewerId, string $locale): ?array;

    /**
     * Published future events, and events of the author that are not published yet.
     *
     * @return list<EventRow>
     */
    public function upcoming(string $city, ?string $viewerId, string $locale, \DateTimeImmutable $now): array;

    /**
     * Events of the viewer that have already started.
     *
     * @return list<EventRow>
     */
    public function started(string $city, string $viewerId, string $locale, \DateTimeImmutable $since, \DateTimeImmutable $now): array;

    public function byRequest(string $authorId, string $requestId): ?string;

    /** @param NewEvent $event */
    public function add(array $event, \DateTimeImmutable $now): void;

    /** Whether the point is in the city or close to it. */
    public function covers(string $city, float $lat, float $lng): bool;

    /** Joining, answers and cancelling of one event go one after another. */
    public function lock(string $id): void;

    public function cancel(string $id): void;

    public function setHow(string $id, string $kind, ?string $value, ?string $photoId): void;

    /** Events of the author that at least one participant has confirmed. */
    public function confirmedMeetings(string $authorId): int;

    /** A future event or a past one with participants, none of whom has confirmed it. */
    public function unfinished(string $authorId, \DateTimeImmutable $now): ?string;

    /** @return list<array{id: string, authorId: string}> */
    public function unasked(\DateTimeImmutable $endedBefore): array;

    public function markAsked(string $id, \DateTimeImmutable $now): void;
}
