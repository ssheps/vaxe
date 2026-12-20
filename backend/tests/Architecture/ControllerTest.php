<?php

declare(strict_types=1);

namespace App\Tests\Architecture;

use App\Dto\ApiResult;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Finder\Finder;

final class ControllerTest extends TestCase
{
    public function testApiControllersOnlyAcceptInputAndApplicationServicesAndReturnDtos(): void
    {
        $files = (new Finder())->files()->in(dirname(__DIR__, 2).'/src/Controller')->name('*Controller.php');
        self::assertNotCount(0, $files);

        foreach ($files as $file) {
            $name = 'App\\Controller\\'.str_replace('/', '\\', substr($file->getRelativePathname(), 0, -4));
            self::assertTrue(class_exists($name), $name);
            $controller = new \ReflectionClass($name);
            self::assertTrue($controller->isFinal(), $name);
            self::assertFalse($controller->getParentClass(), $name);
            $action = $controller->getMethod('__invoke');
            $result = $action->getReturnType();
            self::assertInstanceOf(\ReflectionNamedType::class, $result, $name);
            self::assertFalse($result->allowsNull(), $name);
            self::assertTrue(is_a($result->getName(), ApiResult::class, true), $name);

            foreach ([$controller->getConstructor(), $action] as $method) {
                foreach ($method?->getParameters() ?? [] as $parameter) {
                    $type = $parameter->getType();
                    self::assertInstanceOf(\ReflectionNamedType::class, $type, $name);
                    $dependency = $type->getName();
                    if (in_array($dependency, ['string', 'int', 'bool', 'float'], true)) {
                        continue;
                    }
                    self::assertTrue(
                        str_starts_with($dependency, 'App\\Dto\\')
                        || (str_starts_with($dependency, 'App\\Service\\') && class_exists($dependency)),
                        $name.' cannot depend on '.$dependency,
                    );
                }
            }
        }
    }
}
