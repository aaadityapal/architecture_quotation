<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

// Include database configuration
require_once '../../admin/config.php';

try {
    $pdo = new PDO("mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4", DB_USER, DB_PASS);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch (PDOException $e) {
    echo json_encode(['success' => false, 'message' => 'Database connection failed: ' . $e->getMessage()]);
    exit;
}

// Get JSON input
$input = file_get_contents('php://input');
$data = json_decode($input, true);

// Validate input
if (!isset($data['id']) || !isset($data['service_type']) || !isset($data['heading']) || !isset($data['price_per_sqft']) || !isset($data['unit']) || !isset($data['descriptions'])) {
    echo json_encode(['success' => false, 'message' => 'Missing required fields']);
    exit;
}

$id = intval($data['id']);
$serviceType = trim($data['service_type']);
$heading = trim($data['heading']);
$pricePerSqFt = floatval($data['price_per_sqft']);
$unit = trim($data['unit']);
$descriptions = $data['descriptions'];

// Validate data
if (empty($serviceType) || !in_array($serviceType, ['Interior', 'Construction'])) {
    echo json_encode(['success' => false, 'message' => 'Invalid service type']);
    exit;
}

if (empty($heading)) {
    echo json_encode(['success' => false, 'message' => 'Heading is required']);
    exit;
}

if ($pricePerSqFt <= 0) {
    echo json_encode(['success' => false, 'message' => 'Price per Sq.Ft. must be greater than 0']);
    exit;
}

if (empty($unit)) {
    echo json_encode(['success' => false, 'message' => 'Unit is required']);
    exit;
}

if (!is_array($descriptions) || count($descriptions) === 0) {
    echo json_encode(['success' => false, 'message' => 'At least one description item is required']);
    exit;
}

// Convert descriptions array to JSON
$descriptionsJson = json_encode($descriptions);

try {
    // Update in database
    $stmt = $pdo->prepare("
        UPDATE work_scope_descriptions 
        SET service_type = :service_type,
            heading = :heading, 
            price_per_sqft = :price_per_sqft, 
            unit = :unit,
            descriptions = :descriptions,
            updated_at = NOW()
        WHERE id = :id
    ");

    $stmt->execute([
        ':id' => $id,
        ':service_type' => $serviceType,
        ':heading' => $heading,
        ':price_per_sqft' => $pricePerSqFt,
        ':unit' => $unit,
        ':descriptions' => $descriptionsJson
    ]);

    if ($stmt->rowCount() > 0) {
        echo json_encode([
            'success' => true,
            'message' => 'Work scope description updated successfully'
        ]);
    } else {
        echo json_encode([
            'success' => false,
            'message' => 'No changes made or work scope not found'
        ]);
    }

} catch (PDOException $e) {
    echo json_encode(['success' => false, 'message' => 'Database error: ' . $e->getMessage()]);
}
?>