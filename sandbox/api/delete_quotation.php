<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: DELETE, GET');
header('Access-Control-Allow-Headers: Content-Type');

require_once '../../admin/config.php';

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] !== 'DELETE' && $_SERVER['REQUEST_METHOD'] !== 'GET') {
    echo json_encode(['success' => false, 'message' => 'Only DELETE method is allowed']);
    exit();
}

try {
    // Get quotation ID from query parameter
    if (empty($_GET['id'])) {
        throw new Exception('Quotation ID is required');
    }

    $quotation_id = intval($_GET['id']);

    $conn = getDBConnection();

    // First, get all files associated with this quotation to delete them
    $stmt = $conn->prepare("SELECT file_path FROM quotation_files WHERE quotation_id = ?");
    $stmt->bind_param("i", $quotation_id);
    $stmt->execute();
    $result = $stmt->get_result();

    $files_to_delete = [];
    while ($row = $result->fetch_assoc()) {
        $files_to_delete[] = __DIR__ . '/../' . $row['file_path'];
    }
    $stmt->close();

    // Delete the quotation (cascade will delete related records)
    $stmt = $conn->prepare("DELETE FROM quotations WHERE id = ?");
    $stmt->bind_param("i", $quotation_id);

    if (!$stmt->execute()) {
        throw new Exception('Failed to delete quotation: ' . $stmt->error);
    }

    $affected_rows = $stmt->affected_rows;
    $stmt->close();
    $conn->close();

    if ($affected_rows === 0) {
        throw new Exception('Quotation not found');
    }

    // Delete physical files
    foreach ($files_to_delete as $file_path) {
        if (file_exists($file_path)) {
            unlink($file_path);
        }
    }

    echo json_encode([
        'success' => true,
        'message' => 'Quotation deleted successfully',
        'deleted_files' => count($files_to_delete)
    ]);

} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
?>