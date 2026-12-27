<?php

declare(strict_types=1);

namespace App\Controller\Auth;

use App\Dto\Auth\ProviderRedirect;
use App\Dto\Auth\StartInput;
use App\Service\Auth\SignInWithProvider;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;

final class StartProviderController
{
    #[Route(
        '/api/v2/auth/{provider}/start',
        requirements: ['provider' => 'google|apple'],
        methods: ['POST'],
    )]
    public function __invoke(
        string $provider,
        #[MapRequestPayload(acceptFormat: 'json')] StartInput $input,
        SignInWithProvider $signIn,
    ): ProviderRedirect {
        return $signIn->start($provider, $input->returnTo);
    }
}
