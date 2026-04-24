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
$password = (string)($input['password'] ?? '');

if ($name === '' || $phone === '' || $location === '' || $crop === '' || strlen($password) < 6) {
    send_json(false, 'Please complete all fields. Password must be at least 6 characters.', [], 422);
}

if (!preg_match('/^[0-9]{10}$/', $phone)) {
    send_json(false, 'Phone must be a valid 10-digit number.', [], 422);
}

$db = get_db_connection();

$check = $db->prepare('SELECT id FROM farmers WHERE phone = ? LIMIT 1');
if (!$check) {
    send_json(false, 'Unable to process registration.', [], 500);
}
$check->bind_param('s', $phone);
$check->execute();
$exists = $check->get_result()->fetch_assoc();
$check->close();

if ($exists) {
    send_json(false, 'Phone number is already registered.', [], 409);
}

$passwordHash = password_hash($password, PASSWORD_DEFAULT);

$insert = $db->prepare('INSERT INTO farmers (name, phone, location, crop, password_hash) VALUES (?, ?, ?, ?, ?)');
if (!$insert) {
    send_json(false, 'Unable to create account.', [], 500);
}
$insert->bind_param('sssss', $name, $phone, $location, $crop, $passwordHash);
$ok = $insert->execute();
$insert->close();

if (!$ok) {
    send_json(false, 'Unable to create account.', [], 500);
}

send_json(true, 'Registration successful. Please login.', [
    'user' => [
        'role' => 'farmer',
        'name' => $name,
        'phone' => $phone,
        'location' => $location,
        'crop' => $crop
    ]
]);
