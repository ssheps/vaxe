<?php

declare(strict_types=1);

namespace App\Http;

use App\Dto\CarriesCookies;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpFoundation\Cookie;
use Symfony\Component\HttpKernel\Event\ViewEvent;

final readonly class CookieListener
{
    public function __construct(private ApiResponseFactory $factory)
    {
    }

    /** Before the common renderer, which knows nothing about cookies. */
    #[AsEventListener(priority: 1)]
    public function onView(ViewEvent $event): void
    {
        $result = $event->getControllerResult();
        if (!$result instanceof CarriesCookies) {
            return;
        }
        $response = $this->factory->create($result);
        $response->headers->set('Cache-Control', 'private, no-store');
        foreach ($result->cookies() as $change) {
            $response->headers->setCookie(Cookie::create(
                $change->name,
                $change->value,
                $change->value === null ? 1 : $change->expiresAt,
                $change->path,
                secure: $event->getRequest()->isSecure(),
                httpOnly: true,
                sameSite: Cookie::SAMESITE_LAX,
            ));
        }
        $event->setResponse($response);
    }
}
