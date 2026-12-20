<?php

declare(strict_types=1);

namespace Vaxe\Documents\Dto;

use Symfony\Component\Validator\Constraints as Assert;
use Vaxe\Documents\Entity\DocumentStatus;

final readonly class DocumentQuery
{
    public const int PAGE = 200;

    public function __construct(
        #[Assert\Length(max: 200)]
        public string $q = '',
        #[Assert\Length(max: 40)]
        public ?string $tag = null,
        #[Assert\Length(max: 32)]
        public ?string $type = null,
        public ?DocumentStatus $status = null,
        public bool $archived = false,
        #[Assert\Range(min: 1, max: self::PAGE)]
        public int $limit = self::PAGE,
        #[Assert\Range(min: 0, max: 100000)]
        public int $offset = 0,
    ) {
    }
}
