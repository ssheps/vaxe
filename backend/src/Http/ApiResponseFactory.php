<?php

declare(strict_types=1);

namespace App\Http;

use App\Dto\ApiResult;
use App\Dto\CarriesCookies;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Serializer\Normalizer\AbstractNormalizer;
use Symfony\Component\Serializer\SerializerInterface;

final readonly class ApiResponseFactory
{
    public function __construct(private SerializerInterface $serializer)
    {
    }

    public function create(ApiResult $result, int $status = Response::HTTP_OK): JsonResponse
    {
        // The serializer would take cookies() for a property and show the key of the session to scripts.
        $context = $result instanceof CarriesCookies ? [AbstractNormalizer::IGNORED_ATTRIBUTES => ['cookies']] : [];

        return JsonResponse::fromJsonString($this->serializer->serialize($result, 'json', $context), $status);
    }
}
