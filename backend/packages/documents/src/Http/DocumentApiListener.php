<?php

declare(strict_types=1);

namespace Vaxe\Documents\Http;

use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpFoundation\Cookie;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\Event\ViewEvent;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\Exception\UnauthorizedHttpException;
use Symfony\Component\Serializer\Exception\ExtraAttributesException;
use Symfony\Component\Validator\Exception\ValidationFailedException;
use Vaxe\Documents\Dto\DocumentResult;
use Vaxe\Documents\Dto\Problem;
use Vaxe\Documents\Dto\Session;
use Vaxe\Documents\Dto\TextPage;
use Vaxe\Documents\Exception\DocumentError;
use Vaxe\Documents\Exception\DocumentProblem;
use Vaxe\Documents\Service\DocumentAccess;

/** Guards and renders only the routes of this package. The host application keeps its own rules. */
final readonly class DocumentApiListener
{
    public const string COOKIE = 'vaxe-docs-session';

    public function __construct(private DocumentAccess $access)
    {
    }

    /** Runs right after the router (32). */
    #[AsEventListener(priority: 31)]
    public function onRequest(RequestEvent $event): void
    {
        $request = $event->getRequest();
        if (!$this->owns($request)) {
            return;
        }
        if (!$this->access->enabled()) {
            throw new NotFoundHttpException();
        }
        if ($request->attributes->getBoolean('_vaxe_documents_public')) {
            return;
        }
        $header = (string) $request->headers->get('Authorization');
        $allowed = str_starts_with($header, 'Bearer ')
            ? $this->access->accepts(substr($header, 7))
            : $this->access->acceptsSession((string) $request->cookies->get(self::COOKIE));
        if (!$allowed) {
            throw new UnauthorizedHttpException('Bearer');
        }
    }

    #[AsEventListener]
    public function onView(ViewEvent $event): void
    {
        $result = $event->getControllerResult();
        if ($result instanceof TextPage) {
            $event->setResponse(new Response($result->text, headers: [
                'Content-Type' => 'text/markdown; charset=UTF-8',
                'Cache-Control' => 'private, no-store',
                'X-Content-Type-Options' => 'nosniff',
            ]));

            return;
        }
        if (!$result instanceof DocumentResult) {
            return;
        }
        $response = $this->json($result);
        if ($result instanceof Session) {
            $response->headers->setCookie(Cookie::create(
                self::COOKIE,
                $result->cookie,
                $result->expiresAt,
                secure: $event->getRequest()->isSecure(),
                httpOnly: true,
                sameSite: Cookie::SAMESITE_STRICT,
            ));
        }
        $event->setResponse($response);
    }

    /** Runs before the generic API error handler of the host. */
    #[AsEventListener(priority: 16)]
    public function onException(ExceptionEvent $event): void
    {
        $error = $event->getThrowable();
        if (!$this->owns($event->getRequest())) {
            return;
        }
        if ($error instanceof DocumentError) {
            $event->setResponse($this->json(new Problem($error->problem->value), $this->status($error->problem)));

            return;
        }
        if ($error instanceof ExtraAttributesException) {
            $event->setResponse($this->json(new Problem('invalid_input', array_values($error->getExtraAttributes())), Response::HTTP_UNPROCESSABLE_ENTITY));

            return;
        }
        if (!$error instanceof HttpExceptionInterface) {
            return; // Unexpected: let the host log it and answer 5xx.
        }
        $status = $error->getStatusCode();
        $fields = [];
        $cause = $error->getPrevious();
        if ($cause instanceof ValidationFailedException) {
            foreach ($cause->getViolations() as $violation) {
                $fields[] = $violation->getPropertyPath();
            }
        }
        $code = match ($status) {
            Response::HTTP_BAD_REQUEST => 'malformed_request',
            Response::HTTP_UNAUTHORIZED => 'unauthorized',
            Response::HTTP_NOT_FOUND => 'not_found',
            Response::HTTP_UNSUPPORTED_MEDIA_TYPE => 'unsupported_media_type',
            Response::HTTP_UNPROCESSABLE_ENTITY => 'invalid_input',
            default => 'http_'.$status,
        };
        $response = $this->json(new Problem($code, array_values(array_unique($fields))), $status);
        $response->headers->add($error->getHeaders());
        $event->setResponse($response);
    }

    private function owns(Request $request): bool
    {
        return $request->attributes->getBoolean('_vaxe_documents');
    }

    private function status(DocumentProblem $problem): int
    {
        return match ($problem) {
            DocumentProblem::NotFound, DocumentProblem::RevisionNotFound => Response::HTTP_NOT_FOUND,
            DocumentProblem::ParentUnavailable, DocumentProblem::Cycle => Response::HTTP_UNPROCESSABLE_ENTITY,
            default => Response::HTTP_CONFLICT,
        };
    }

    private function json(DocumentResult $result, int $status = Response::HTTP_OK): JsonResponse
    {
        $response = new JsonResponse($result, $status);
        $response->headers->set('Cache-Control', 'private, no-store');

        return $response;
    }
}
