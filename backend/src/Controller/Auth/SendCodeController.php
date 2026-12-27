<?php

declare(strict_types=1);

namespace App\Controller\Auth;

use App\Dto\Auth\CodeSent;
use App\Dto\Auth\EmailInput;
use App\Dto\Browser;
use App\Service\Auth\SignInByEmail;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;

final class SendCodeController
{
    #[Route(
        '/api/v2/{locale}/auth/email',
        requirements: ['locale' => 'ru|en|vi'],
        methods: ['POST'],
    )]
    public function __invoke(
        string $locale,
        #[MapRequestPayload(acceptFormat: 'json')] EmailInput $input,
        Browser $browser,
        SignInByEmail $signIn,
    ): CodeSent {
        return $signIn->send($input->email, $locale, $browser->device);
    }
}
