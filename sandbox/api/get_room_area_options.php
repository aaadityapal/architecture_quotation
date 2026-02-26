<?php
header('Content-Type: application/json');
require_once '../../admin/config.php';

try {
    $conn = getDBConnection();
    $query = "SELECT name, category FROM room_area_options ORDER BY category, name ASC";
    $result = $conn->query($query);

    $options = [];
    if ($result) {
        while ($row = $result->fetch_assoc()) {
            $options[] = $row;
        }
    }

    echo json_encode(['success' => true, 'options' => $options]);
} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>