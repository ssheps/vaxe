<?php

declare(strict_types=1);

namespace App\Service;

use App\Dto\GenerationJob;
use Symfony\Component\Messenger\Attribute\AsMessageHandler;

#[AsMessageHandler]
final readonly class RunGenerationJob
{
    public function __construct(private GenerationStore $store, private DraftGenerator $generator)
    {
    }

    public function __invoke(GenerationJob $job): void
    {
        $input = $this->store->claim($job->id);
        if ($input === null) {
            return;
        }
        try {
            $draft = $this->generator->generate($input);
            if ($input['slot'] !== 'cover') {
                $this->validateArticle($input, $draft);
            }
        } catch (\DomainException $error) {
            $this->store->finish($job->id, 'insufficient', $error->getMessage(), null);

            return;
        } catch (\JsonException | \UnexpectedValueException) {
            $this->store->finish($job->id, 'failed', 'invalid_output', null);

            return;
        } catch (\Throwable) {
            $this->store->finish($job->id, 'uncertain', 'check_provider', null);

            return;
        }
        $this->store->finish($job->id, 'draft_ready', null, $draft);
    }

    /** @param array<string,mixed> $work
     * @param array<string,mixed> $draft
     */
    private function validateArticle(array $work, array $draft): void
    {
        if (($draft['status'] ?? null) === 'insufficient') {
            throw new \DomainException('insufficient');
        }
        if (($draft['locale'] ?? null) !== $work['locale']) {
            throw new \DomainException('language_mismatch');
        }
        $tags = $draft['tags'] ?? null;
        $paragraphs = $draft['paragraphs'] ?? null;
        if (count($draft) !== 9 || ($draft['status'] ?? null) !== 'draft'
            || ($draft['cityId'] ?? null) !== $work['locality_id'] || ($draft['slot'] ?? null) !== $work['slot']
            || !in_array($draft['illustration'] ?? null, ['coffee','ping','scooter','neutral'], true)
            || !is_array($tags) || !array_is_list($tags) || !$tags || count($tags) > 3
            || !is_array($paragraphs) || !array_is_list($paragraphs) || count($paragraphs) < 2 || count($paragraphs) > 4) {
            throw new \UnexpectedValueException();
        }
        foreach ($tags as $tag) {
            if (!in_array($tag, ['coffee','food','sport','walks','beach','games','trips'], true)) {
                throw new \UnexpectedValueException();
            }
        }
        if (count(array_unique($tags)) !== count($tags)) {
            throw new \UnexpectedValueException();
        }
        $this->checkText($draft['title'] ?? null, 60);
        $this->checkText($draft['idea'] ?? null, 70);
        $length = $facts = 0;
        foreach ($paragraphs as $row) {
            $ids = $row['factIds'] ?? null;
            if (!is_array($row) || count($row) !== 3 || !is_array($ids) || !array_is_list($ids)
                || ($row['kind'] ?? null) !== ($ids ? 'fact' : 'suggestion')) {
                throw new \UnexpectedValueException();
            }
            $length += $this->checkText($row['text'] ?? null, 650);
            foreach ($ids as $id) {
                if (!is_string($id) || !isset($work['payload']['facts'][$id])) {
                    throw new \UnexpectedValueException();
                }
                ++$facts;
            }
        }
        if (!$facts || $length < 220 || $length > 650) {
            throw new \UnexpectedValueException();
        }
    }

    private function checkText(mixed $value, int $max): int
    {
        if (!is_string($value) || !trim($value) || mb_strlen($value) > $max || preg_match('~https?://|[<>]~i', $value)) {
            throw new \UnexpectedValueException();
        }

        return mb_strlen($value);
    }
}
