<?php

declare(strict_types=1);

namespace App\Http;

use App\Dto\Browser;
use App\Dto\Entrant;
use App\Dto\Member;
use App\Dto\Viewer;
use App\Exception\RequestDenied;
use App\Service\Auth\Sessions;
use App\Service\Legal\Consents;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Controller\ValueResolverInterface;
use Symfony\Component\HttpKernel\ControllerMetadata\ArgumentMetadata;

final readonly class PeopleResolver implements ValueResolverInterface
{
    public function __construct(private Sessions $sessions, private Consents $consents)
    {
    }

    /** @return iterable<Browser|Viewer|Entrant|Member> */
    public function resolve(Request $request, ArgumentMetadata $argument): iterable
    {
        $type = $argument->getType();
        if (!in_array($type, [Browser::class, Viewer::class, Entrant::class, Member::class], true)) {
            return [];
        }
        $cookie = static function (string $name) use ($request): ?string {
            $value = $request->cookies->get($name);

            return is_string($value) && $value !== '' && strlen($value) <= 2000 ? $value : null;
        };
        if ($type === Browser::class) {
            return [new Browser($cookie(Browser::SESSION), $cookie(Browser::SIGN_IN), $cookie(Browser::DEVICE))];
        }
        $account = $this->sessions->accountOf($cookie(Browser::SESSION));
        if ($type === Viewer::class) {
            return [new Viewer($account)];
        }

        $account ??= throw new RequestDenied('sign_in_required', 401);
        if ($type === Entrant::class) {
            return [new Entrant($account)];
        }
        $this->consents->check($account);

        return [new Member($account)];
    }
}
