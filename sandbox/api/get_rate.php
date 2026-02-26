<?php
header('Content-Type: application/json');
require_once '../../admin/config.php';

try {
    if (!isset($_GET['heading']) || !isset($_GET['service_type'])) {
        throw new Exception('Missing required parameters');
    }

    $heading = $_GET['heading'];
    $serviceType = $_GET['service_type'];

    $conn = getDBConnection();

    // Check if the table has service_type column structure
    // We'll prepare logic that accounts for it
    $stmt = $conn->prepare("SELECT rate, unit FROM work_scope_rates WHERE heading_name = ? AND service_type = ? LIMIT 1");
    $stmt->bind_param("ss", $heading, $serviceType);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($row = $result->fetch_assoc()) {
        echo json_encode([
            'success' => true,
            'rate' => (float) $row['rate'],
            'unit' => $row['unit']
        ]);
    } else {
        // Try fallback without service type if needed, or just return not found
        // For now, strict match
        echo json_encode([
            'success' => false,
            'message' => 'Rate not found for this heading and service type'
        ]);
    }

} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
?>