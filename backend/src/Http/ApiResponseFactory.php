<?php

declare(strict_types=1);

namespace App\Http;

use App\Dto\ApiResult;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Serializer\SerializerInterface;

final readonly class ApiResponseFactory
{
    public function __construct(private SerializerInterface $serializer)
    {
    }

    public function create(ApiResult $result, int $status = Response::HTTP_OK): JsonResponse
    {
        return JsonResponse::fromJsonString($this->serializer->serialize($result, 'json'), $status);
    }
}
