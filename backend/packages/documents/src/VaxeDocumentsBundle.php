<?php

declare(strict_types=1);

namespace Vaxe\Documents;

use Symfony\Component\Config\Definition\Configurator\DefinitionConfigurator;
use Symfony\Component\DependencyInjection\ContainerBuilder;
use Symfony\Component\DependencyInjection\Loader\Configurator\ContainerConfigurator;
use Symfony\Component\DependencyInjection\Reference;
use Symfony\Component\HttpKernel\Bundle\AbstractBundle;
use Vaxe\Documents\Http\DocumentApiListener;
use Vaxe\Documents\Repository\DoctrineDocumentStore;
use Vaxe\Documents\Repository\PostgresDocumentArchive;
use Vaxe\Documents\Repository\PostgresDocumentReader;
use Vaxe\Documents\Service\DocumentAccess;
use Vaxe\Documents\Service\DocumentArchive;
use Vaxe\Documents\Service\DocumentEditor;
use Vaxe\Documents\Service\DocumentLibrary;
use Vaxe\Documents\Service\DocumentReader;
use Vaxe\Documents\Service\DocumentStore;
use Vaxe\Documents\Service\DocumentText;
use Vaxe\Documents\Service\DocumentTransfer;

final class VaxeDocumentsBundle extends AbstractBundle
{
    public function configure(DefinitionConfigurator $definition): void
    {
        $definition->rootNode()
            ->children()
                ->scalarNode('entity_manager')->info('Doctrine entity manager that owns the documents')->cannotBeEmpty()->defaultValue('default')->end()
                ->scalarNode('api_key')->info('Shared API key. An empty value turns the HTTP API off')->defaultValue('')->end()
            ->end();
    }

    /** @param array{entity_manager: string, api_key: string} $config */
    public function loadExtension(array $config, ContainerConfigurator $container, ContainerBuilder $builder): void
    {
        $services = $container->services()->defaults()->autowire()->autoconfigure();
        $manager = new Reference(sprintf('doctrine.orm.%s_entity_manager', $config['entity_manager']));

        $services->set(DocumentStore::class, DoctrineDocumentStore::class)->arg('$em', $manager);
        $services->set(DocumentReader::class, PostgresDocumentReader::class)->arg('$em', $manager);
        $services->set(DocumentArchive::class, PostgresDocumentArchive::class)->arg('$em', $manager);
        $services->set(DocumentTransfer::class);
        $services->load(__NAMESPACE__.'\\Command\\', __DIR__.'/Command/');
        $services->set(DocumentEditor::class);
        $services->set(DocumentLibrary::class);
        $services->set(DocumentText::class);
        $services->set(DocumentAccess::class)->arg('$key', $config['api_key']);
        $services->set(DocumentApiListener::class);
        $services->load(__NAMESPACE__.'\\Http\\Controller\\', __DIR__.'/Http/Controller/')->tag('controller.service_arguments');
    }
}
