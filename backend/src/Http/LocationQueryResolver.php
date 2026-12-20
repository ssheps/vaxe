<?php

declare(strict_types=1);

namespace App\Http;

use App\Dto\LocationQuery;
use App\Exception\LocationError;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Controller\ValueResolverInterface;
use Symfony\Component\HttpKernel\ControllerMetadata\ArgumentMetadata;
use Symfony\Component\Validator\Validator\ValidatorInterface;

final readonly class LocationQueryResolver implements ValueResolverInterface
{
    public function __construct(private ValidatorInterface $validator)
    {
    }

    /** @return iterable<LocationQuery> */
    public function resolve(Request $request, ArgumentMetadata $argument): iterable
    {
        if ($argument->getType() !== LocationQuery::class) {
            return [];
        }
        if ($request->getContentTypeFormat() !== 'json') {
            throw new LocationError('unsupported_media_type', 415);
        }
        $raw = $request->getContent();
        if (strlen($raw) > 2048) {
            throw new LocationError('payload_too_large', 413);
        }
        try {
            $fields = json_decode($raw, true, 8, JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            throw new LocationError('malformed_json', 400);
        }
        // Flat objects only. Count property tokens before accepting decoded keys (JSON permits repeats).
        if (!is_array($fields) || preg_match_all('/"(?:[^"\\\\]|\\\\.)*+"\s*:/s', $raw) !== count($fields)) {
            throw new LocationError();
        }
        $query = $this->parse($fields);
        if (count($this->validator->validate($query))) {
            throw new LocationError();
        }

        return [$query];
    }

    /** @param array<array-key, mixed> $fields */
    private function parse(array $fields): LocationQuery
    {
        $source = $fields['source'] ?? null;
        if ($source === 'manual' && count($fields) === 2 && is_int($fields['cityId'] ?? null)) {
            return LocationQuery::manual($fields['cityId']);
        }
        $time = $fields['capturedAt'] ?? null;
        if ($source !== 'browser' || count($fields) !== 5 || !is_string($time)
            || !preg_match('/^\d{4}-\d\d-\d\dT[0-2]\d:[0-5]\d:[0-5]\d(?:\.\d{1,3})?Z$/D', $time)) {
            throw new LocationError();
        }
        $date = \DateTimeImmutable::createFromFormat(str_contains($time, '.') ? 'Y-m-d\TH:i:s.vp' : 'Y-m-d\TH:i:sp', $time);
        if (!$date || \DateTimeImmutable::getLastErrors()) {
            throw new LocationError();
        }

        return LocationQuery::browser(
            $this->number($fields['latitude'] ?? null),
            $this->number($fields['longitude'] ?? null),
            $this->number($fields['accuracyMeters'] ?? null),
            $date,
        );
    }

    private function number(mixed $value): float
    {
        if ((!is_float($value) && !is_int($value)) || !is_finite($value)) {
            throw new LocationError();
        }

        return $value;
    }
}
