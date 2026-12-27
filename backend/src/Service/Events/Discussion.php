<?php

declare(strict_types=1);

namespace App\Service\Events;

use App\Dto\Account;
use App\Dto\Events\EventPost;
use App\Exception\RequestDenied;
use App\Service\Moderation\KindText;
use Psr\Clock\ClockInterface;

/** Comments stay open after the meeting: that is where people tell how it went. */
final readonly class Discussion
{
    private const int COMMENTS_A_MINUTE = 6;

    public function __construct(private TalkStore $talk, private ShowEvents $show, private KindText $kind, private ClockInterface $clock)
    {
    }

    /** @param 'ru'|'en'|'vi' $locale */
    public function comment(Account $person, string $id, string $text, string $locale): EventPost
    {
        $this->show->visible($id, $locale, $person->id);
        if ($person->name === null) {
            throw new RequestDenied('name_required', 409);
        }
        if (!$this->kind->accepts($text)) {
            throw new RequestDenied('comment_unkind', 422);
        }
        $now = $this->clock->now();
        if ($this->talk->commentsSince($person->id, $now->modify('-1 minute')) >= self::COMMENTS_A_MINUTE) {
            throw new RequestDenied('too_many_comments', 429);
        }
        $this->talk->comment($id, $person->id, $text, $now);

        return $this->show->one($id, $locale, $person->id);
    }

    /** @param 'ru'|'en'|'vi' $locale */
    public function like(Account $person, string $id, bool $on, string $locale): EventPost
    {
        $this->show->visible($id, $locale, $person->id);
        $this->talk->like($id, $person->id, $on);

        return $this->show->one($id, $locale, $person->id);
    }

    /** @param 'ru'|'en'|'vi' $locale */
    public function report(Account $person, string $id, string $reason, string $locale): void
    {
        $this->show->visible($id, $locale, $person->id);
        $this->talk->report($id, $person->id, $reason);
    }
}
