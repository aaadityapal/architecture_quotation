<?php
header('Content-Type: application/json');
require_once '../../admin/config.php';

try {
    $input = json_decode(file_get_contents('php://input'), true);

    if (!isset($input['scopes']) || !is_array($input['scopes'])) {
        throw new Exception('Invalid input data');
    }

    $conn = getDBConnection();
    $savedCount = 0;

    foreach ($input['scopes'] as $scope) {
        $heading = $scope['heading'];
        $serviceType = $scope['service_type'];
        $rate = floatval($scope['rate']);
        $unit = isset($scope['unit']) ? $scope['unit'] : 'Sq.Ft'; // Get unit
        $descriptionArray = $scope['description_array']; // Expecting array of strings

        if (empty($heading) || empty($serviceType) || empty($descriptionArray) || !is_array($descriptionArray)) {
            continue;
        }

        // Skip "Custom Work Scope"
        if ($heading === 'Custom Work Scope') {
            continue;
        }

        // Clean and prepare the new description text for comparison
        $newCleanText = '';
        foreach ($descriptionArray as $d) {
            $newCleanText .= trim(strip_tags($d));
        }
        $newCleanText = str_replace(' ', '', $newCleanText);

        // Check if exists using UNIT as well
        $stmt = $conn->prepare("SELECT id, descriptions FROM work_scope_descriptions WHERE heading = ? AND service_type = ? AND price_per_sqft = ? AND unit = ?");
        $stmt->bind_param("ssds", $heading, $serviceType, $rate, $unit);
        $stmt->execute();
        $result = $stmt->get_result();

        $exists = false;
        while ($row = $result->fetch_assoc()) {
            $existingDescs = json_decode($row['descriptions'], true);
            if (is_array($existingDescs)) {
                $existingText = '';
                foreach ($existingDescs as $ed) {
                    $existingText .= trim(strip_tags($ed));
                }
                $existingText = str_replace(' ', '', $existingText);

                // Compare
                if ($existingText === $newCleanText) {
                    $exists = true;
                    break;
                }
            }
        }

        if (!$exists) {
            // INSERT NEW with UNIT
            $descriptionsJson = json_encode($descriptionArray);

            if ($descriptionsJson) {
                $stmtInsert = $conn->prepare("INSERT INTO work_scope_descriptions (heading, service_type, descriptions, price_per_sqft, unit) VALUES (?, ?, ?, ?, ?)");
                $stmtInsert->bind_param("sssss", $heading, $serviceType, $descriptionsJson, $rate, $unit);
                if ($stmtInsert->execute()) {
                    $savedCount++;
                }
            }
        }
    }

    echo json_encode(['success' => true, 'saved_count' => $savedCount]);

} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>