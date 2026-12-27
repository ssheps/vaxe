<?php

declare(strict_types=1);

namespace App\Http;

use App\Controller\Admin\OpenSessionController;
use App\Dto\AdminSession;
use App\Exception\AdminDenied;
use App\Service\AdminAccess;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpFoundation\Cookie;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\Event\ViewEvent;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

final readonly class AdminGuard
{
    public const string COOKIE = 'vaxe-admin-session';
    private const string CONTROLLERS = 'App\\Controller\\Admin\\';

    public function __construct(private AdminAccess $access, private ApiResponseFactory $factory)
    {
    }

    /**
     * Runs right after the router (32). It looks at the chosen controller, not at the path:
     * a new admin controller is closed from the start and an encoded path cannot slip by.
     */
    #[AsEventListener(priority: 31)]
    public function onRequest(RequestEvent $event): void
    {
        $request = $event->getRequest();
        $controller = $request->attributes->get('_controller');
        if (!is_string($controller) || !str_starts_with($controller, self::CONTROLLERS)) {
            return;
        }
        if (!$this->access->enabled()) {
            throw new NotFoundHttpException();
        }
        if ($controller !== OpenSessionController::class && !$this->access->accepts((string) $request->cookies->get(self::COOKIE))) {
            throw new AdminDenied();
        }
    }

    /** Before the common renderer, which knows nothing about cookies. */
    #[AsEventListener(priority: 1)]
    public function onView(ViewEvent $event): void
    {
        $result = $event->getControllerResult();
        if (!$result instanceof AdminSession) {
            return;
        }
        $response = $this->factory->create($result);
        $response->headers->set('Cache-Control', 'private, no-store');
        $response->headers->setCookie(Cookie::create(
            self::COOKIE,
            $result->cookie,
            $result->expiresAt,
            '/api/admin',
            secure: $event->getRequest()->isSecure(),
            httpOnly: true,
            sameSite: Cookie::SAMESITE_STRICT,
        ));
        $event->setResponse($response);
    }
}
