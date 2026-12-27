<?php

declare(strict_types=1);

namespace App\Service\Events;

use App\Dto\Account;
use App\Dto\Events\EventInput;
use App\Dto\Events\EventPost;
use App\Exception\RequestDenied;
use App\Service\Auth\AccountStore;
use App\Service\Moderation\KindText;
use App\Service\UnitOfWork;
use Psr\Clock\ClockInterface;
use Symfony\Component\Uid\Uuid;

final readonly class CreateEvent
{
    /** Drawn by the web client: features/events/pictures.ts. */
    private const array PICTURES = [
        'coffee', 'pho', 'banhmi', 'dice', 'cards', 'tower',
        'sunrise', 'day', 'golden', 'evening', 'night',
    ];

    public function __construct(
        private EventStore $events,
        private AccountStore $accounts,
        private PhotoStore $photos,
        private CityAreas $areas,
        private EventRules $rules,
        private ReadableText $text,
        private KindText $kind,
        private Newcomers $newcomers,
        private ShowEvents $show,
        private UnitOfWork $work,
        private ClockInterface $clock,
    ) {
    }

    /** @param 'ru'|'en'|'vi' $locale */
    public function __invoke(Account $author, string $city, string $locale, EventInput $input): EventPost
    {
        $saved = $this->events->byRequest($author->id, $input->requestId);
        if ($saved !== null) {
            return $this->show->one($saved, $locale, $author->id);
        }
        $found = $this->areas->city($city);
        $now = $this->clock->now();
        $startsAt = $this->rules->start($input->date, $input->time, $found['timeZone'], $now);
        $this->check($author, $city, $input, array_column($found['config']['templates'] ?? [], 'code'));
        [$areaLat, $areaLng] = $input->lat !== null && $input->lng !== null ? $this->areas->blur($input->lat, $input->lng) : [null, null];

        $id = $this->work->run(function () use ($author, $city, $input, $found, $now, $startsAt, $areaLat, $areaLng): string {
            // Two tabs of one newcomer must not get two events.
            $this->accounts->lock($author->id);
            $saved = $this->events->byRequest($author->id, $input->requestId);
            if ($saved !== null) {
                return $saved;
            }
            $this->newcomers->checkNext($author->id);
            if ($input->approve && !$this->newcomers->isExperienced($author->id)) {
                throw new RequestDenied('approve_needs_experience', 403);
            }
            $id = Uuid::v7()->toRfc4122();
            $this->events->add([
                'id' => $id,
                'requestId' => $input->requestId,
                'authorId' => $author->id,
                'city' => $city,
                'kind' => $input->kind,
                'title' => $input->title,
                'about' => $input->about,
                'date' => $input->date,
                'time' => $input->time,
                'timeZone' => $found['timeZone'],
                'startsAt' => $startsAt,
                'place' => $input->place,
                'lat' => $input->lat,
                'lng' => $input->lng,
                'areaCode' => $input->lat !== null && $input->lng !== null ? $this->areas->nearest($city, $input->lat, $input->lng) : null,
                'areaLat' => $areaLat,
                'areaLng' => $areaLng,
                'picture' => $input->picture,
                'photoId' => $input->photo,
                'approve' => $input->approve,
            ], $now);

            return $id;
        });

        return $this->show->one($id, $locale, $author->id);
    }

    /**
     * @param list<string> $kinds
     *
     * @throws RequestDenied
     */
    private function check(Account $author, string $city, EventInput $input, array $kinds): void
    {
        $refuse = static fn (string $reason, int $status = 422) => throw new RequestDenied($reason, $status);
        if ($author->name === null) {
            $refuse('name_required', 409);
        }
        if ($input->kind !== 'own' && !in_array($input->kind, $kinds, true)) {
            $refuse('kind_unknown');
        }
        if (!in_array($input->picture, self::PICTURES, true)) {
            $refuse('picture_unknown');
        }
        if (!$this->text->accepts($input->title)) {
            $refuse('title_unreadable');
        }
        if (!$this->text->accepts($input->about)) {
            $refuse('about_unreadable');
        }
        foreach (['title' => $input->title, 'about' => $input->about, 'place' => $input->place] as $field => $text) {
            if (!$this->kind->accepts($text)) {
                $refuse($field.'_unkind');
            }
        }
        if (($input->lat === null) !== ($input->lng === null)
            || ($input->lat !== null && $input->lng !== null && !$this->events->covers($city, $input->lat, $input->lng))) {
            $refuse('place_outside');
        }
        if ($input->photo !== null && ($this->photos->find($input->photo)['accountId'] ?? null) !== $author->id) {
            $refuse('photo_not_found');
        }
    }
}
