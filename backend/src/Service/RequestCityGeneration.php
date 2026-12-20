<?php

declare(strict_types=1);

namespace App\Service;

use App\Dto\GenerationRequest;

final readonly class RequestCityGeneration
{
    public function __construct(private GenerationStore $store)
    {
    }

    /** @return array<string,mixed> */
    public function __invoke(GenerationRequest $request): array
    {
        return $this->store->schedule($request);
    }

    /** @param array<string,mixed> $report
     * @return array<string,mixed>
     */
    public function progress(array $report): array
    {
        $ids = [];
        foreach ($report['cities'] as $row) {
            foreach ($row['slots'] as $work) {
                if ($work['jobId']) {
                    $ids[] = $work['jobId'];
                }
            }
        }
        $statuses = $this->store->statuses($ids);
        $waiting = $ready = $failed = $blocked = 0;
        foreach ($report['cities'] as &$city) {
            foreach ($city['slots'] as &$slot) {
                if ($slot['jobId']) {
                    $slot['status'] = $statuses[$slot['jobId']] ?? 'uncertain';
                }
                match ($slot['status']) {
                    'queued', 'running' => ++$waiting,
                    'draft_ready' => ++$ready,
                    'blocked','insufficient','cancelled' => ++$blocked,
                    default => ++$failed,
                };
            }
        }
        $report['status'] = $waiting ? 'waiting' : ($failed ? 'failed' : ($blocked ? ($ready ? 'partial' : 'blocked') : 'ready'));

        return $report;
    }
}
