<?php

declare(strict_types=1);

namespace Vaxe\Documents\Tests\Architecture;

use PHPUnit\Framework\TestCase;
use Symfony\Component\Finder\Finder;

/** The package must be able to leave this repository at any time. */
final class IndependenceTest extends TestCase
{
    public function testSourcesUseOnlyDeclaredLibraries(): void
    {
        $files = (new Finder())->files()->in([dirname(__DIR__, 2).'/src', dirname(__DIR__, 2).'/config', dirname(__DIR__, 2).'/migrations'])->name('*.php');
        self::assertNotCount(0, $files);
        foreach ($files as $file) {
            foreach (\PhpToken::tokenize($file->getContents()) as $token) {
                if ($token->is([T_NAME_QUALIFIED, T_NAME_FULLY_QUALIFIED]) && substr_count(ltrim($token->text, '\\'), '\\') > 0) {
                    self::assertMatchesRegularExpression(
                        '/^\\\\?(Vaxe\\\\Documents|Doctrine|Symfony|Psr|ORM|Assert)\\\\/',
                        $token->text.'\\',
                        $file->getRelativePathname(),
                    );
                }
            }
        }
    }
}
