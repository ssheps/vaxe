<?php

declare(strict_types=1);

namespace App\Service;

use App\Dto\GenerationRequest;

interface GenerationStore
{
    /** @return array<string,mixed> */
    public function schedule(GenerationRequest $request): array;

    /** @param list<string> $ids
     * @return array<string,string>
     */
    public function statuses(array $ids): array;

    /** @return array<string,mixed>|null */
    public function claim(string $jobId): ?array;

    /** @param array<string,mixed>|null $artifact */
    public function finish(string $jobId, string $status, ?string $reason, ?array $artifact): void;
}
