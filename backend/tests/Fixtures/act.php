<?php

declare(strict_types=1);

// One request in a process of its own, with its own connection: RaceTest starts several at once.
use App\Dto\Browser;
use App\Kernel;
use Symfony\Component\HttpFoundation\Request;

require dirname(__DIR__).'/bootstrap.php';

[, $token, $method, $path, $body] = $_SERVER['argv'];
// Without debug a cache built before the last change of the code would answer.
$app = new Kernel('test', true);
$app->boot();
$response = $app->handle(Request::create($path, $method, cookies: [Browser::SESSION => $token], server: ['CONTENT_TYPE' => 'application/json'], content: $body));
echo json_encode(['status' => $response->getStatusCode(), 'body' => json_decode((string) $response->getContent(), true)], JSON_THROW_ON_ERROR);
