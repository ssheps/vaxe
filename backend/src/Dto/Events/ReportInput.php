<?php

declare(strict_types=1);

namespace App\Dto\Events;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class ReportInput
{
    #[Assert\NotBlank, Assert\Length(max: 300)]
    public string $reason;

    public function __construct(string $reason)
    {
        $this->reason = trim($reason);
    }
}
