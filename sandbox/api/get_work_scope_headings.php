<?php
header('Content-Type: application/json');
require_once '../../admin/config.php';

try {
    $conn = getDBConnection();

    // Fetch unique work scope headings from previous quotations
    // Filter out empty ones
    // Fetch unique work scope headings from the descriptions table
    // Filter out empty ones
    $query = "SELECT DISTINCT heading FROM work_scope_descriptions WHERE heading IS NOT NULL AND heading != '' ORDER BY heading ASC";
    $result = $conn->query($query);

    $customHeadings = [];
    if ($result) {
        while ($row = $result->fetch_assoc()) {
            $customHeadings[] = $row['heading'];
        }
    }

    echo json_encode([
        'success' => true,
        'headings' => $customHeadings
    ]);

} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage(),
        'headings' => []
    ]);
}
?>