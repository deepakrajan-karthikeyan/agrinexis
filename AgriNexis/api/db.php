<?php

declare(strict_types=1);

function get_db_connection(): mysqli
{
    static $connection = null;

    if ($connection instanceof mysqli) {
        return $connection;
    }

    $config = require __DIR__ . '/config.php';

    $connection = @new mysqli(
        $config['db_host'],
        $config['db_user'],
        $config['db_password'],
        '',
        (int) $config['db_port']
    );

    if ($connection->connect_error) {
        send_json(false, 'Unable to connect to MySQL. Start Apache and MySQL in XAMPP.', [], 500);
    }

    $databaseName = preg_replace('/[^a-zA-Z0-9_]/', '', (string) $config['db_name']);
    if ($databaseName === '') {
        send_json(false, 'Invalid database name in api/config.php.', [], 500);
    }

    if (!$connection->query("CREATE DATABASE IF NOT EXISTS `{$databaseName}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci")) {
        send_json(false, 'Unable to create database.', [], 500);
    }

    if (!$connection->select_db($databaseName)) {
        send_json(false, 'Unable to select database.', [], 500);
    }

    $connection->set_charset('utf8mb4');

    $createFarmers = "
        CREATE TABLE IF NOT EXISTS farmers (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(120) NOT NULL,
            phone VARCHAR(20) NOT NULL UNIQUE,
            location VARCHAR(150) NOT NULL,
            crop VARCHAR(100) NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    ";

    $createContacts = "
        CREATE TABLE IF NOT EXISTS contact_messages (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(120) NOT NULL,
            phone VARCHAR(20) NOT NULL,
            location VARCHAR(150) NOT NULL,
            crop VARCHAR(100) NOT NULL,
            message TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    ";

    if (!$connection->query($createFarmers) || !$connection->query($createContacts)) {
        send_json(false, 'Unable to initialize database tables.', [], 500);
    }

    return $connection;
}
