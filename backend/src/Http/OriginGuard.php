<?php

declare(strict_types=1);

namespace App\Http;

use App\Exception\RequestDenied;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpKernel\Event\RequestEvent;

/** Another site must not act with the cookies of a visitor. SameSite=Lax is the first barrier, this is the second. */
final readonly class OriginGuard
{
    #[AsEventListener(priority: 30)]
    public function onRequest(RequestEvent $event): void
    {
        $request = $event->getRequest();
        $origin = $request->headers->get('Origin');
        if ($origin === null || $request->isMethodSafe() || !str_starts_with($request->getPathInfo(), '/api/')) {
            return;
        }
        if (preg_replace('~^https?://~', '', $origin) !== $request->getHttpHost()) {
            throw new RequestDenied('foreign_origin', 403);
        }
    }
}
