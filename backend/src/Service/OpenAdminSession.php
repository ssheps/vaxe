<?php

declare(strict_types=1);

namespace App\Service;

use App\Dto\AdminSession;
use App\Dto\AdminSessionInput;
use App\Exception\AdminDenied;

final readonly class OpenAdminSession
{
    public function __construct(private AdminAccess $access)
    {
    }

    /** @throws AdminDenied */
    public function __invoke(AdminSessionInput $input): AdminSession
    {
        return $this->access->open($input->token) ?? throw new AdminDenied();
    }
}
