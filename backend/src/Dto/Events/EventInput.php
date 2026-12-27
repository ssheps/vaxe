<?php

declare(strict_types=1);

namespace App\Dto\Events;

use App\Service\Events\EventRules;
use Symfony\Component\Validator\Constraints as Assert;

final readonly class EventInput
{
    #[Assert\NotBlank, Assert\Length(max: EventRules::TITLE)]
    public string $title;

    #[Assert\Length(max: EventRules::ABOUT)]
    public string $about;

    #[Assert\NotBlank, Assert\Length(max: 80)]
    public string $place;

    public function __construct(
        /** Made up by the client once for one event: a repeated request creates nothing new. */
        #[Assert\Uuid]
        public string $requestId,
        #[Assert\Regex('/^[a-z0-9-]{1,40}$/D')]
        public string $kind,
        string $title,
        string $about,
        #[Assert\Regex('/^\d{4}-\d\d-\d\d$/D')]
        public string $date,
        #[Assert\Regex('/^\d\d:\d\d$/D')]
        public string $time,
        string $place,
        #[Assert\Regex('/^[a-z]{1,20}$/D')]
        public string $picture,
        #[Assert\Range(min: -90, max: 90)]
        public ?float $lat = null,
        #[Assert\Range(min: -180, max: 180)]
        public ?float $lng = null,
        #[Assert\Uuid]
        public ?string $photo = null,
        public bool $approve = false,
    ) {
        $this->title = trim((string) preg_replace('/\s+/u', ' ', $title));
        $this->about = trim($about);
        $this->place = trim($place);
    }
}
