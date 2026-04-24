<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';
require __DIR__ . '/db.php';

require_post();

$input = get_json_input();
$name = trim((string)($input['name'] ?? ''));
$phone = trim((string)($input['phone'] ?? ''));
$location = trim((string)($input['location'] ?? ''));
$crop = trim((string)($input['crop'] ?? ''));
$message = trim((string)($input['message'] ?? ''));

if ($name === '' || $phone === '' || $location === '' || $crop === '' || $message === '') {
    send_json(false, 'Please fill all fields.', [], 422);
}

if (!preg_match('/^[0-9]{10}$/', $phone)) {
    send_json(false, 'Phone must be a valid 10-digit number.', [], 422);
}

$db = get_db_connection();
$stmt = $db->prepare('INSERT INTO contact_messages (name, phone, location, crop, message) VALUES (?, ?, ?, ?, ?)');
if (!$stmt) {
    send_json(false, 'Unable to submit message.', [], 500);
}
$stmt->bind_param('sssss', $name, $phone, $location, $crop, $message);
$ok = $stmt->execute();
$stmt->close();

if (!$ok) {
    send_json(false, 'Unable to submit message.', [], 500);
}

send_json(true, 'Thank you! Your message has been submitted.');
