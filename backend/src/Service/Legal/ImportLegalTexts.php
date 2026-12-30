<?php

declare(strict_types=1);

namespace App\Service\Legal;

use App\Dto\Legal\LegalText;
use App\Exception\InvalidLegalText;
use App\Service\UnitOfWork;

/** A published version stays as it is: other words need the next version. */
final readonly class ImportLegalTexts
{
    public function __construct(private LegalStore $store, private UnitOfWork $work)
    {
    }

    /**
     * @param list<LegalText> $texts
     *
     * @return int how many texts are new
     *
     * @throws InvalidLegalText
     */
    public function __invoke(array $texts): int
    {
        return $this->work->run(function () use ($texts): int {
            $added = 0;
            foreach ($texts as $text) {
                if ($this->store->add($text)) {
                    ++$added;
                } elseif ($this->store->find($text->code, $text->version, $text->locale) != $text) {
                    throw new InvalidLegalText(sprintf('%s %d %s is already published with other words, add the next version', $text->code, $text->version, $text->locale));
                }
            }

            return $added;
        });
    }
}
