<?php

declare(strict_types=1);

namespace App\Dto\Events;

use App\Service\Events\EventRules;
use Symfony\Component\Validator\Constraints as Assert;

final readonly class CommentInput
{
    #[Assert\NotBlank, Assert\Length(max: EventRules::COMMENT)]
    public string $text;

    public function __construct(string $text)
    {
        $this->text = trim($text);
    }
}
