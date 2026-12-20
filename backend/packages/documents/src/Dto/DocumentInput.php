<?php

declare(strict_types=1);

namespace Vaxe\Documents\Dto;

use Symfony\Component\Validator\Constraints as Assert;
use Vaxe\Documents\Entity\DocumentStatus;

final readonly class DocumentInput
{
    /** @param list<string> $tags */
    public function __construct(
        #[Assert\Regex(self::SLUG), Assert\Length(max: 120)]
        public string $slug,
        #[Assert\NotBlank(normalizer: 'trim'), Assert\Length(max: 200)]
        public string $title,
        #[Assert\Length(max: 200000)]
        public string $body = '',
        #[Assert\Regex(self::UUID)]
        public ?string $parentId = null,
        #[Assert\Regex('/^[a-z][a-z0-9-]*$/D'), Assert\Length(max: 32)]
        public string $type = 'page',
        public DocumentStatus $status = DocumentStatus::Draft,
        #[Assert\Range(min: 0, max: 1000000)]
        public int $position = 0,
        #[Assert\Type('list'), Assert\Count(max: 20), Assert\Unique]
        #[Assert\All([new Assert\NotNull(), new Assert\Type('string'), new Assert\Regex(self::SLUG), new Assert\Length(max: 40)])]
        public array $tags = [],
    ) {
    }

    private const string SLUG = '/^[a-z0-9]+(-[a-z0-9]+)*$/D';
    private const string UUID = '/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/D';
}
