<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';
require __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    send_json(false, 'Method not allowed.', [], 405);
}

$db = get_db_connection();
$query = $db->query('SELECT id, name, phone, location, crop, created_at FROM farmers ORDER BY id DESC');
if (!$query) {
    send_json(false, 'Unable to fetch farmers.', [], 500);
}

$farmers = [];
while ($row = $query->fetch_assoc()) {
    $farmers[] = [
        'id' => (int)$row['id'],
        'name' => (string)$row['name'],
        'phone' => (string)$row['phone'],
        'location' => (string)$row['location'],
        'crop' => (string)$row['crop'],
        'createdAt' => (string)$row['created_at']
    ];
}

send_json(true, 'Farmers fetched successfully.', [
    'farmers' => $farmers
]);
