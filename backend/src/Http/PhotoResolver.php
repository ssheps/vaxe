<?php

declare(strict_types=1);

namespace App\Http;

use App\Dto\Events\PhotoFile;
use App\Dto\Events\PhotoUpload;
use App\Exception\RequestDenied;
use App\Service\Events\CleanJpeg;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Controller\ValueResolverInterface;
use Symfony\Component\HttpKernel\ControllerMetadata\ArgumentMetadata;
use Symfony\Component\HttpKernel\Event\ViewEvent;

/** Pictures travel as they are: there is no JSON around them in either direction. */
final readonly class PhotoResolver implements ValueResolverInterface
{
    /** @return iterable<PhotoUpload> */
    public function resolve(Request $request, ArgumentMetadata $argument): iterable
    {
        if ($argument->getType() !== PhotoUpload::class) {
            return [];
        }
        if ($request->headers->get('Content-Type') !== 'image/jpeg') {
            throw new RequestDenied('unsupported_media_type', 415);
        }
        if ((int) $request->headers->get('Content-Length', '0') > CleanJpeg::MAX_BYTES) {
            throw new RequestDenied('payload_too_large', 413);
        }

        return [new PhotoUpload($request->getContent())];
    }

    #[AsEventListener(priority: 1)]
    public function onView(ViewEvent $event): void
    {
        $photo = $event->getControllerResult();
        if ($photo instanceof PhotoFile) {
            $event->setResponse(new Response($photo->bytes, Response::HTTP_OK, [
                'Content-Type' => 'image/jpeg',
                'Content-Security-Policy' => "default-src 'none'",
                'X-Content-Type-Options' => 'nosniff',
                // A private photo must not stay with the next person at this device.
                'Cache-Control' => $photo->shared ? 'private, max-age=3600' : 'private, no-store',
            ]));
        }
    }
}
