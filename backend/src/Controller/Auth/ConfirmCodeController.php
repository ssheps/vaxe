<?php

declare(strict_types=1);

namespace App\Controller\Auth;

use App\Dto\Auth\CodeInput;
use App\Dto\Auth\SignedIn;
use App\Service\Auth\SignInByEmail;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;

final class ConfirmCodeController
{
    #[Route(
        '/api/v2/{locale}/auth/email/confirm',
        requirements: ['locale' => 'ru|en|vi'],
        methods: ['POST'],
    )]
    public function __invoke(
        string $locale,
        #[MapRequestPayload(acceptFormat: 'json')] CodeInput $input,
        SignInByEmail $signIn,
    ): SignedIn {
        return $signIn->confirm($input->email, $input->code, $locale);
    }
}
