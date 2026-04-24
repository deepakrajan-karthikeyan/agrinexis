<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';
require __DIR__ . '/db.php';

require_post();

$input = get_json_input();
$farmerId = (int)($input['farmerId'] ?? 0);

if ($farmerId <= 0) {
    send_json(false, 'Invalid farmer ID.', [], 422);
}

$db = get_db_connection();
$stmt = $db->prepare('DELETE FROM farmers WHERE id = ? LIMIT 1');
if (!$stmt) {
    send_json(false, 'Unable to delete farmer.', [], 500);
}
$stmt->bind_param('i', $farmerId);
$stmt->execute();
$affectedRows = $stmt->affected_rows;
$stmt->close();

if ($affectedRows < 1) {
    send_json(false, 'Farmer not found.', [], 404);
}

send_json(true, 'Farmer deleted successfully.');
