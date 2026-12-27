<?php

declare(strict_types=1);

namespace App\Controller\Auth;

use App\Dto\Auth\CallbackInput;
use App\Dto\Auth\SignedIn;
use App\Dto\Browser;
use App\Service\Auth\SignInWithProvider;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;

final class FinishProviderController
{
    #[Route(
        '/api/v2/{locale}/auth/callback',
        requirements: ['locale' => 'ru|en|vi'],
        methods: ['POST'],
    )]
    public function __invoke(
        string $locale,
        #[MapRequestPayload(acceptFormat: 'json')] CallbackInput $input,
        Browser $browser,
        SignInWithProvider $signIn,
    ): SignedIn {
        return $signIn->finish($browser->signIn, $input->code, $input->state, $locale);
    }
}
