<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET');
header('Access-Control-Allow-Headers: Content-Type');

require_once '../../admin/config.php';

try {
    $conn = getDBConnection();

    // Get current year and month
    $year = date('Y');
    $month = date('m');

    // Base pattern: AH/YYYY/MM/XXX/W
    $base_pattern = "AH/{$year}/{$month}/";

    // Find the highest number used this month
    $sql = "SELECT reference_number FROM quotations 
            WHERE reference_number LIKE ? 
            ORDER BY reference_number DESC 
            LIMIT 1";

    $pattern = $base_pattern . '%';
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("s", $pattern);
    $stmt->execute();
    $result = $stmt->get_result();

    $next_number = 1;

    if ($row = $result->fetch_assoc()) {
        // Extract the number from the reference (e.g., AH/2026/01/001/W -> 001)
        $last_ref = $row['reference_number'];
        preg_match('/\/(\d+)\/W$/', $last_ref, $matches);

        if (isset($matches[1])) {
            $next_number = intval($matches[1]) + 1;
        }
    }

    // Format the number with leading zeros (3 digits)
    $formatted_number = str_pad($next_number, 3, '0', STR_PAD_LEFT);

    // Generate the new reference number
    $new_reference = $base_pattern . $formatted_number . '/W';

    $stmt->close();
    $conn->close();

    echo json_encode([
        'success' => true,
        'reference_number' => $new_reference,
        'next_number' => $next_number
    ]);

} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
?>