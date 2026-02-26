<?php
header('Content-Type: application/json');
require_once '../../admin/config.php';

try {
    $data = json_decode(file_get_contents('php://input'), true);
    $name = $data['name'] ?? '';
    // Default to 'Custom' if no category provided, or maintain category if sent
    $category = $data['category'] ?? 'Custom';

    if (empty($name)) {
        throw new Exception("Name is required");
    }

    $conn = getDBConnection();

    // Check if exists
    $check = $conn->prepare("SELECT id FROM room_area_options WHERE name = ?");
    $check->bind_param("s", $name);
    $check->execute();
    if ($check->get_result()->num_rows > 0) {
        echo json_encode(['success' => true, 'message' => 'Option already exists']);
        exit;
    }

    $stmt = $conn->prepare("INSERT INTO room_area_options (name, category) VALUES (?, ?)");
    $stmt->bind_param("ss", $name, $category);

    if ($stmt->execute()) {
        echo json_encode(['success' => true, 'id' => $stmt->insert_id]);
    } else {
        throw new Exception("Database error: " . $stmt->error);
    }

} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>