<?php

declare(strict_types=1);

// Adds a random API key to a local env file. An existing key is kept.
$file = $argv[1] ?? null;
if (!is_string($file)) {
    fwrite(STDERR, "Usage: init-key.php <env file>\n");
    exit(2);
}
$current = is_file($file) ? (string) file_get_contents($file) : '';
if (!preg_match('/^DOCS_API_KEY=/m', $current)) {
    $line = ($current === '' || str_ends_with($current, "\n") ? '' : "\n").'DOCS_API_KEY='.bin2hex(random_bytes(24))."\n";
    if (file_put_contents($file, $line, FILE_APPEND | LOCK_EX) === false) {
        exit(1);
    }
}
echo "The knowledge base key is DOCS_API_KEY in $file\n";
