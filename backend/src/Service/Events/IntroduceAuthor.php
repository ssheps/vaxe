<?php

declare(strict_types=1);

namespace App\Service\Events;

use App\Dto\Account;
use App\Dto\Events\EventPost;
use App\Dto\Events\HowInput;
use App\Exception\RequestDenied;
use App\Service\Moderation\KindText;

/** One way to recognise the author. Only those who go see it: the owner has accepted this risk. */
final readonly class IntroduceAuthor
{
    public function __construct(private EventStore $events, private PhotoStore $photos, private ShowEvents $show, private KindText $kind)
    {
    }

    /** @param 'ru'|'en'|'vi' $locale */
    public function __invoke(Account $author, string $id, HowInput $input, string $locale): EventPost
    {
        $event = $this->show->visible($id, $locale, $author->id);
        if ($event['authorId'] !== $author->id) {
            throw new RequestDenied('not_author', 403);
        }
        if ($event['status'] !== 'published' || $this->show->phase($event) === 'past') {
            throw new RequestDenied('event_started', 409);
        }
        if ($input->kind === 'photo') {
            if ($input->photo === null || ($this->photos->find($input->photo)['accountId'] ?? null) !== $author->id) {
                throw new RequestDenied('photo_not_found', 422);
            }
            $this->events->setHow($id, 'photo', null, $input->photo);
        } else {
            if ($input->kind === 'look' && !$this->kind->accepts($input->value)) {
                throw new RequestDenied('how_unkind', 422);
            }
            $this->events->setHow($id, $input->kind, $this->value($input->kind, $input->value), null);
        }

        return $this->show->one($id, $locale, $author->id);
    }

    private function value(string $kind, string $value): string
    {
        $found = match ($kind) {
            'telegram' => preg_match('~^(?:https?://)?(?:t\.me/|@)?([a-z]\w{4,31})/?$~iD', $value, $parts) ? '@'.$parts[1] : null,
            'whatsapp' => preg_match('/^\+?\d{8,15}$/D', $phone = (string) preg_replace('/[\s().-]/', '', $value)) ? '+'.ltrim($phone, '+') : null,
            'link' => preg_match('~^https://[a-z0-9-]+(\.[a-z0-9-]+)+(/[\x21-\x7e]*)?$~iD', $value) ? $value : null,
            default => mb_strlen($value) >= 3 ? $value : null,
        };

        return $found ?? throw new RequestDenied('how_invalid', 422);
    }
}
