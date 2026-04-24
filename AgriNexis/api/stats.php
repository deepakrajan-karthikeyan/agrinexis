<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';
require __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    send_json(false, 'Method not allowed.', [], 405);
}

$db = get_db_connection();

$farmersResult = $db->query('SELECT COUNT(*) AS total FROM farmers');
$contactsResult = $db->query('SELECT COUNT(*) AS total FROM contact_messages');

if (!$farmersResult || !$contactsResult) {
    send_json(false, 'Unable to fetch platform statistics.', [], 500);
}

$farmersCount = (int) ($farmersResult->fetch_assoc()['total'] ?? 0);
$contactsCount = (int) ($contactsResult->fetch_assoc()['total'] ?? 0);

$farmsConnected = $farmersCount;
$waterSavedKl = ($farmersCount * 7.5) + ($contactsCount * 1.2);
$yieldIncreasedPercent = min(65.0, 8.0 + ($farmersCount * 0.35));

send_json(true, 'Stats fetched successfully.', [
    'farmsConnected' => $farmsConnected,
    'waterSavedKl' => round($waterSavedKl, 1),
    'yieldIncreasedPercent' => round($yieldIncreasedPercent, 1),
    'sourceCounts' => [
        'farmers' => $farmersCount,
        'contactMessages' => $contactsCount
    ],
    'updatedAt' => date('c')
]);
