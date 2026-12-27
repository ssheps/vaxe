<?php

declare(strict_types=1);

namespace App\Dto\Events;

use App\Dto\ApiResult;

/** Null means "not for this viewer", an empty list means "nobody yet". */
final readonly class EventPost implements ApiResult
{
    /**
     * @param array{slug: string, name: string} $city
     * @param array{name: string|null, meetings: int} $author
     * @param array{name: string|null, lat: float|null, lng: float|null, areaLat: float|null, areaLng: float|null} $place
     * @param array{kind: string, value: string|null, photo: string|null}|null $how
     * @param list<string>|null $people names of those who go
     * @param list<array{id: string, name: string}>|null $requests only for the author who confirms people
     * @param list<array{id: string, name: string, mine: bool, text: string, at: string}>|null $talk
     */
    public function __construct(
        public EventCard $card,
        public array $city,
        public string $about,
        public array $author,
        public array $place,
        public ?array $how,
        public ?array $people,
        public ?array $requests,
        public ?array $talk,
        public bool $canJoin,
        /** The author has company and has not told how to be found. */
        public bool $asksHow,
        /** The viewer went there and has not told whether the meeting took place. */
        public bool $asksMeeting,
        public ?bool $met,
    ) {
    }
}
