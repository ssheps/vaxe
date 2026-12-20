<?php

declare(strict_types=1);

namespace App\Service;

use App\Dto\CityRequestAccepted;
use App\Dto\CityRequestInput;
use App\Dto\GenerationRequest;
use App\Exception\CityNotFound;
use Psr\Log\LoggerInterface;

/** A left address is the only guest action that may start preparing a city, and only once per city. */
final readonly class RequestCity
{
    private const int ARTICLES = 3;

    public function __construct(
        private CityRequests $requests,
        private RequestCityGeneration $generate,
        private LoggerInterface $logger,
    ) {
    }

    public function __invoke(string $city, string $locale, CityRequestInput $input): CityRequestAccepted
    {
        $id = $this->requests->add($city, $input->email, $locale);
        if ($id === null) {
            throw new CityNotFound();
        }
        if (!$this->requests->isPrepared($id)) {
            $this->prepare($id, $city, $locale);
        }

        return new CityRequestAccepted();
    }

    private function prepare(int $id, string $city, string $locale): void
    {
        try {
            // The rehearsal leaves no trace, so a city without approved facts can be tried again later.
            $plan = ($this->generate)(new GenerationRequest('articles', [$city], null, $locale, self::ARTICLES, dryRun: true));
            if ($plan['status'] === 'blocked') {
                $this->logger->info('City preparation is waiting for editors.', ['cityId' => $id]);

                return;
            }
            $report = ($this->generate)(new GenerationRequest('articles', [$city], null, $locale, self::ARTICLES));
            if ($report['status'] !== 'blocked') {
                $this->requests->markPrepared($id, $report['batchId']);
            }
        } catch (\InvalidArgumentException|\DomainException $error) {
            // Generation can be off or out of quota. The address is already saved.
            $this->logger->info('City preparation did not start.', ['cityId' => $id, 'reason' => $error->getMessage()]);
        }
    }
}
