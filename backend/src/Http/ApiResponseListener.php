<?php

declare(strict_types=1);

namespace App\Http;

use App\Dto\ApiError;
use App\Dto\ApiResult;
use App\Exception\AdminDenied;
use App\Exception\CityNotFound;
use App\Exception\LocationError;
use App\Exception\RequestDenied;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Event\ViewEvent;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

final readonly class ApiResponseListener
{
    public function __construct(private ApiResponseFactory $factory)
    {
    }

    #[AsEventListener]
    public function onView(ViewEvent $event): void
    {
        $result = $event->getControllerResult();
        if ($result instanceof ApiResult) {
            $response = $this->factory->create($result);
            $response->headers->set('Cache-Control', 'private, no-store');
            $event->setResponse($response);
        }
    }

    #[AsEventListener(priority: -32)]
    public function onException(ExceptionEvent $event): void
    {
        if (!str_starts_with($event->getRequest()->getPathInfo(), '/api/')) {
            return;
        }

        $error = $event->getThrowable();
        [$status, $code] = match (true) {
            $error instanceof LocationError => [$error->status, $error->reason],
            $error instanceof RequestDenied => [$error->status, $error->reason],
            $error instanceof AdminDenied => [Response::HTTP_UNAUTHORIZED, 'unauthorized'],
            $error instanceof CityNotFound => [Response::HTTP_NOT_FOUND, 'city_not_found'],
            $error instanceof HttpExceptionInterface => [$error->getStatusCode(), 'http_'.$error->getStatusCode()],
            default => [Response::HTTP_INTERNAL_SERVER_ERROR, 'internal_error'],
        };
        $response = $this->factory->create(new ApiError($code), $status);
        $response->headers->set('Cache-Control', 'private, no-store');
        if ($error instanceof HttpExceptionInterface) {
            $response->headers->add($error->getHeaders());
        }
        $event->setResponse($response);
    }
}
