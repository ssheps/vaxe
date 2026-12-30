<?php

declare(strict_types=1);

// Adds a random key of the admin area to a local env file. An existing key is kept and never printed.
$file = $argv[1] ?? null;
if (!is_string($file)) {
    fwrite(STDERR, "Usage: init-admin-key.php <env file>\n");
    exit(2);
}
$current = is_file($file) ? (string) file_get_contents($file) : '';
if (!preg_match('/^ADMIN_KEY=/m', $current)) {
    $line = ($current === '' || str_ends_with($current, "\n") ? '' : "\n").'ADMIN_KEY='.bin2hex(random_bytes(24))."\n";
    if (file_put_contents($file, $line, FILE_APPEND | LOCK_EX) === false) {
        exit(1);
    }
}
echo "The admin area key is ADMIN_KEY in $file\n";
