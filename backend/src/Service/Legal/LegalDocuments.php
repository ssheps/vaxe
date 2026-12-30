<?php

declare(strict_types=1);

namespace App\Service\Legal;

use App\Dto\Legal\LegalText;
use App\Exception\RequestDenied;
use Psr\Clock\ClockInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

final readonly class LegalDocuments
{
    /** The agreement with the person and the consent to process personal data. */
    public const array CODES = ['terms', 'data'];

    public function __construct(
        private LegalStore $store,
        private ClockInterface $clock,
        #[Autowire('%kernel.environment%')] private string $environment,
    ) {
    }

    /** @return list<array{code: string, version: int}>|null null while at least one document is not in force */
    public function current(): ?array
    {
        $versions = $this->versions();
        $documents = [];
        foreach (self::CODES as $code) {
            if (!isset($versions[$code])) {
                return null;
            }
            $documents[] = ['code' => $code, 'version' => $versions[$code]];
        }

        return $documents;
    }

    /** Without a version: the one in force. */
    public function show(string $locale, string $code, ?int $version = null): LegalText
    {
        $current = $this->versions()[$code] ?? null;
        $wanted = $version ?? $current;
        $text = $wanted === null ? null : $this->store->find($code, $wanted, $locale);
        if ($text === null
            || ($text->draft && !$this->withDrafts())
            || new \DateTimeImmutable($text->effectiveAt) > $this->clock->now()) {
            throw new RequestDenied('document_not_found', 404);
        }

        return $text;
    }

    /** @return array<string, int> */
    private function versions(): array
    {
        return $this->store->current($this->clock->now(), $this->withDrafts());
    }

    private function withDrafts(): bool
    {
        return $this->environment !== 'prod';
    }
}
