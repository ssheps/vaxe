<?php

declare(strict_types=1);

use App\Kernel;
use App\Service\EditorialEvent;
use Symfony\Component\Dotenv\Dotenv;

require dirname(__DIR__).'/vendor/autoload.php';
(new Dotenv())->bootEnv(dirname(__DIR__).'/.env');
$kernel = new Kernel($_SERVER['APP_ENV'], false);
$kernel->boot();
if (!in_array($kernel->getEnvironment(), ['dev','test'], true)) {
    throw new RuntimeException('This local consumer requires dev/test. Configure authenticated Kafka before deploying.');
}
$handle = $kernel->getContainer()->get(EditorialEvent::class);
$config = new RdKafka\Conf();
$config->set('metadata.broker.list', 'kafka:9092');
$config->set('group.id', 'vaxe-generation-intake-v1-'.$kernel->getEnvironment());
$config->set('enable.auto.commit', 'false');
$config->set('enable.auto.offset.store', 'false');
$config->set('auto.offset.reset', 'earliest');
$consumer = new RdKafka\KafkaConsumer($config);
$consumer->subscribe(['vaxe.editorial.generation.requested.v1'.($kernel->getEnvironment() === 'test' ? '.test' : '')]);
do {
    $message = $consumer->consume(1000);
    if (in_array($message->err, [RD_KAFKA_RESP_ERR__PARTITION_EOF, RD_KAFKA_RESP_ERR__TIMED_OUT], true)) {
        continue;
    }
    if ($message->err !== RD_KAFKA_RESP_ERR_NO_ERROR) {
        throw new RuntimeException($message->errstr());
    }
    try {
        $report = $handle((string) $message->key, (string) $message->payload);
        fwrite(STDOUT, json_encode($report, JSON_THROW_ON_ERROR).PHP_EOL);
    } catch (InvalidArgumentException | DomainException | JsonException $error) {
        $record = json_encode([
            'partition' => $message->partition,
            'offset' => $message->offset,
            'hash' => hash('sha256', (string) $message->payload),
            'code' => $error instanceof JsonException ? 'malformed_json' : $error->getMessage(),
        ], JSON_THROW_ON_ERROR);
        if (!file_put_contents(dirname(__DIR__).'/var/rejected-events.jsonl', $record.PHP_EOL, FILE_APPEND | LOCK_EX)) {
            throw new RuntimeException('Could not log rejected event');
        }
    }
    $consumer->commit($message);
    if (in_array('--once', $argv, true)) {
        break;
    }
} while (true);
