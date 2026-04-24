<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';
require __DIR__ . '/db.php';

require_post();

$input = get_json_input();
$role = trim((string)($input['role'] ?? 'farmer'));
$id = trim((string)($input['id'] ?? ''));
$password = (string)($input['password'] ?? '');

if ($id === '' || $password === '') {
    send_json(false, 'Please enter credentials.', [], 422);
}

$config = require __DIR__ . '/config.php';

if ($role === 'admin') {
    if ($id === $config['admin_id'] && $password === $config['admin_password']) {
        send_json(true, 'Admin login successful', [
            'user' => [
                'role' => 'admin',
                'name' => 'Platform Admin'
            ]
        ]);
    }

    send_json(false, 'Invalid admin credentials.', [], 401);
}

$db = get_db_connection();
$stmt = $db->prepare('SELECT id, name, phone, location, crop, password_hash FROM farmers WHERE phone = ? LIMIT 1');
if (!$stmt) {
    send_json(false, 'Unable to process login.', [], 500);
}
$stmt->bind_param('s', $id);
$stmt->execute();
$result = $stmt->get_result();
$user = $result ? $result->fetch_assoc() : null;
$stmt->close();

if (!$user || !password_verify($password, (string)$user['password_hash'])) {
    send_json(false, 'Invalid farmer phone or password.', [], 401);
}

send_json(true, 'Login successful', [
    'user' => [
        'role' => 'farmer',
        'id' => (int)$user['id'],
        'name' => (string)$user['name'],
        'phone' => (string)$user['phone'],
        'location' => (string)$user['location'],
        'crop' => (string)$user['crop']
    ]
]);
