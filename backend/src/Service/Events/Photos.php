<?php

declare(strict_types=1);

namespace App\Service\Events;

use App\Dto\Account;
use App\Dto\Events\PhotoFile;
use App\Dto\Events\PhotoSaved;
use App\Dto\Events\PhotoUpload;
use App\Exception\RequestDenied;
use App\Service\Demo\DemoMode;
use Psr\Clock\ClockInterface;
use Symfony\Component\Uid\Uuid;

final readonly class Photos
{
    private const int A_DAY = 20;

    public function __construct(private PhotoStore $store, private CleanJpeg $clean, private DemoMode $demo, private ClockInterface $clock)
    {
    }

    public function save(Account $owner, PhotoUpload $upload): PhotoSaved
    {
        $now = $this->clock->now();
        if ($this->store->addedSince($owner->id, $now->modify('-1 day')) >= self::A_DAY) {
            throw new RequestDenied('too_many_photos', 429);
        }
        $bytes = ($this->clean)($upload->bytes) ?? throw new RequestDenied('photo_unreadable', 422);
        $id = Uuid::v4()->toRfc4122();
        // Nobody checks photos yet, so outside the demo they stay visible to the owner only.
        $this->store->add($id, $owner->id, $this->demo->enabled(), $bytes, $now);

        return new PhotoSaved($id);
    }

    public function show(string $id, ?string $viewerId): PhotoFile
    {
        $photo = $this->store->find($id);
        $uses = $photo === null ? ['cover' => false, 'hint' => false] : $this->store->uses($id, $viewerId);
        $shared = $uses['cover'] && $photo !== null && $photo['approved'];
        $bytes = $photo !== null && ($shared || $uses['hint'] || $photo['accountId'] === $viewerId) ? $this->store->read($id) : null;

        return new PhotoFile($bytes ?? throw new RequestDenied('photo_not_found', 404), $shared);
    }
}
