<?php

declare(strict_types=1);

namespace Vaxe\Documents\Tests\Integration;

use Doctrine\DBAL\Connection;
use Symfony\Bundle\FrameworkBundle\Console\Application;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\Console\Tester\CommandTester;

final class DocumentTransferTest extends KernelTestCase
{
    private const string ROOT = '00000000-0000-7000-8000-000000000001';
    private const string CHILD = '00000000-0000-7000-8000-000000000002';
    private Connection $db;
    private string $directory;

    protected function setUp(): void
    {
        self::bootKernel();
        $db = self::getContainer()->get('doctrine.dbal.docs_connection');
        self::assertInstanceOf(Connection::class, $db);
        $this->db = $db;
        $name = $db->fetchOne('SELECT current_database()');
        self::assertIsString($name);
        self::assertMatchesRegularExpression('/^vaxe_doc_test\d*$/', $name);
        $db->beginTransaction();
        $this->directory = sys_get_temp_dir().'/documents-'.bin2hex(random_bytes(6));
        mkdir($this->directory);
    }

    protected function tearDown(): void
    {
        while ($this->db->isTransactionActive()) {
            $this->db->rollBack();
        }
        foreach (['dump.json', 'again.json'] as $file) {
            if (is_file("$this->directory/$file")) {
                unlink("$this->directory/$file");
            }
        }
        rmdir($this->directory);
        parent::tearDown();
    }

    private function runCommand(string $command, string $file, int $status = 0): string
    {
        self::assertNotNull(self::$kernel);
        $tester = new CommandTester(new Application(self::$kernel)->find('vaxe:documents:'.$command));
        self::assertSame($status, $tester->execute(['file' => "$this->directory/$file"]), $tester->getDisplay());

        return (string) preg_replace('/\s+/', ' ', $tester->getDisplay());
    }

    /**
     * The child goes first: the order of rows must not matter.
     *
     * @param array<string, mixed> $root
     * @param array<string, mixed> $child
     */
    private function write(array $root = [], array $child = [], int $revision = 2): void
    {
        $common = ['body' => "Текст\n", 'type' => 'page', 'status' => 'active', 'created_at' => '2026-12-20T10:00:00+00:00'];
        $document = [...$common, 'position' => 0, 'version' => 2, 'updated_at' => '2026-12-20T11:00:00+00:00', 'archived_at' => null];
        $documents = [
            [...$document, 'id' => self::CHILD, 'parent_id' => self::ROOT, 'slug' => 'child', 'title' => 'Child', ...$child],
            [...$document, 'id' => self::ROOT, 'parent_id' => null, 'slug' => 'root', 'title' => 'Root', ...$root],
        ];
        $revisions = [];
        foreach ([self::CHILD, self::ROOT] as $id) {
            foreach ([1, $revision] as $version) {
                $revisions[] = [...$common, 'document_id' => $id, 'version' => $version, 'parent_id' => null, 'slug' => 'old', 'title' => 'Old', 'tags' => ['php'], 'archived' => false];
            }
        }
        $tags = [['document_id' => self::ROOT, 'tag_code' => 'php']];
        file_put_contents("$this->directory/dump.json", json_encode([
            'format' => 'vaxe-documents/1',
            'counts' => ['documents' => 2, 'tags' => 1, 'revisions' => 4],
            'documents' => $documents, 'tags' => $tags, 'revisions' => $revisions,
        ], JSON_THROW_ON_ERROR));
    }

    public function testRoundTripIsLosslessAndNeverOverwrites(): void
    {
        $this->write();
        self::assertStringContainsString('Imported 2 documents and 4 revisions', $this->runCommand('import', 'dump.json'));
        $this->runCommand('export', 'again.json');
        self::assertSame(0600, fileperms("$this->directory/again.json") & 0777);
        $this->runCommand('export', 'again.json', 1);
        self::assertStringContainsString('not empty', $this->runCommand('import', 'again.json', 1));

        $first = file_get_contents("$this->directory/again.json");
        $this->db->executeStatement('DELETE FROM documents');
        $this->runCommand('import', 'again.json');
        unlink("$this->directory/dump.json");
        $this->runCommand('export', 'dump.json');
        self::assertSame($first, file_get_contents("$this->directory/dump.json"));
    }

    public function testDamagedTreeIsRefusedAsAWhole(): void
    {
        $archived = ['archived_at' => '2026-12-20T11:00:00+00:00'];
        foreach ([
            'cycle' => [['parent_id' => self::CHILD], [], 2],
            'inside an archived one' => [$archived, [], 2],
            'without its current revision' => [[], [], 3],
            'database refused' => [['status' => 'unknown'], [], 2],
            'The database refused' => [[], ['parent_id' => '00000000-0000-7000-8000-000000000009'], 2],
        ] as $message => [$root, $child, $revision]) {
            $this->write($root, $child, $revision);
            $output = $this->runCommand('import', 'dump.json', 1);
            self::assertStringContainsString($message, $output);
            self::assertStringContainsString('Nothing was changed', $output);
            self::assertSame(0, $this->db->fetchOne('SELECT count(*) FROM documents'));
        }
        $this->runCommand('import', 'missing.json', 1);
    }
}
