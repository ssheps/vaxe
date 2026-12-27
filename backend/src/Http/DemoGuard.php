<?php

declare(strict_types=1);

namespace App\Http;

use App\Service\Demo\DemoMode;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/** Without the demo mode its controllers do not exist. Looks at the chosen controller, like AdminGuard. */
final readonly class DemoGuard
{
    public function __construct(private DemoMode $demo)
    {
    }

    #[AsEventListener(priority: 31)]
    public function onRequest(RequestEvent $event): void
    {
        $controller = $event->getRequest()->attributes->get('_controller');
        if (is_string($controller) && str_starts_with($controller, 'App\\Controller\\Demo\\') && !$this->demo->enabled()) {
            throw new NotFoundHttpException();
        }
    }
}
