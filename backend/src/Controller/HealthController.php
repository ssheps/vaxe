<?php

declare(strict_types=1);

namespace App\Controller;

use App\Dto\Health;
use Symfony\Component\Routing\Attribute\Route;

final class HealthController
{
    #[Route('/api/health', methods: ['GET'])]
    public function __invoke(): Health
    {
        return new Health('ok');
    }
}
