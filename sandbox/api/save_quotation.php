<?php
header('Content-Type: application/json');
require_once '../../admin/config.php';

try {
    $input = json_decode(file_get_contents('php://input'), true);
    if (!$input) {
        throw new Exception("Invalid JSON input");
    }

    $conn = getDBConnection();
    $conn->begin_transaction();

    // Extract basic info
    $refNo = $input['reference_number'] ?? '';
    if (empty($refNo))
        throw new Exception("Reference Number is required");

    // Check if exists
    $stmt = $conn->prepare("SELECT id FROM quotations WHERE reference_number = ?");
    $stmt->bind_param("s", $refNo);
    $stmt->execute();
    $res = $stmt->get_result();
    $existing = $res->fetch_assoc();
    $stmt->close();

    $quotationId = 0;

    // Prepare params
    $date = $input['date'] ?? date('Y-m-d');
    $clientName = $input['client_name'] ?? '';
    $fatherName = $input['father_name'] ?? '';
    $mobile = $input['mobile'] ?? '';
    $email = $input['email'] ?? '';
    $permAddr = $input['permanent_address'] ?? '';
    $siteAddr = $input['site_address'] ?? '';
    $subject = $input['subject'] ?? '';
    $project = $input['project'] ?? '';
    $serviceType = $input['service_type'] ?? 'Civil';
    $miscPerc = $input['misc_percentage'] ?? 0;
    $transPerc = $input['transport_percentage'] ?? 0;

    if ($existing) {
        $quotationId = $existing['id'];
        // Update
        $stmt = $conn->prepare("UPDATE quotations SET date=?, client_name=?, father_name=?, mobile=?, email=?, permanent_address=?, site_address=?, subject=?, project=?, service_type=?, misc_percentage=?, transport_percentage=? WHERE id=?");
        $stmt->bind_param(
            "sssssssssssdi",
            $date,
            $clientName,
            $fatherName,
            $mobile,
            $email,
            $permAddr,
            $siteAddr,
            $subject,
            $project,
            $serviceType,
            $miscPerc,
            $transPerc,
            $quotationId
        );
        $stmt->execute();
        $stmt->close();

        // Delete existing children (Floors and downwards)
        $conn->query("DELETE FROM quotation_floors WHERE quotation_id = $quotationId");

    } else {
        // Insert
        $stmt = $conn->prepare("INSERT INTO quotations (reference_number, date, client_name, father_name, mobile, email, permanent_address, site_address, subject, project, service_type, misc_percentage, transport_percentage, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft')");
        $stmt->bind_param(
            "ssssssssssssd",
            $refNo,
            $date,
            $clientName,
            $fatherName,
            $mobile,
            $email,
            $permAddr,
            $siteAddr,
            $subject,
            $project,
            $serviceType,
            $miscPerc,
            $transPerc
        );
        $stmt->execute();
        $quotationId = $conn->insert_id;
        $stmt->close();
    }

    // Process Floors
    if (!empty($input['floors']) && is_array($input['floors'])) {
        $floorOrder = 0;
        foreach ($input['floors'] as $floor) {
            $floorName = $floor['floorName'];
            $floorOrder++;

            $stmt = $conn->prepare("INSERT INTO quotation_floors (quotation_id, floor_name, floor_order) VALUES (?, ?, ?)");
            $stmt->bind_param("isi", $quotationId, $floorName, $floorOrder);
            $stmt->execute();
            $floorId = $conn->insert_id;
            $stmt->close();

            // Process Work Scopes
            if (!empty($floor['workScopes']) && is_array($floor['workScopes'])) {
                $scopeOrder = 0;
                foreach ($floor['workScopes'] as $scope) {
                    $scopeName = $scope['heading'];
                    if (empty($scopeName))
                        continue; // Skip empty headings

                    $scopeOrder++;

                    $stmt = $conn->prepare("INSERT INTO quotation_work_scopes (floor_id, work_scope_name, work_scope_order) VALUES (?, ?, ?)");
                    $stmt->bind_param("isi", $floorId, $scopeName, $scopeOrder);
                    $stmt->execute();
                    $scopeId = $conn->insert_id;
                    $stmt->close();

                    // Process Room Areas
                    if (!empty($scope['roomAreas']) && is_array($scope['roomAreas'])) {
                        $roomOrder = 0;
                        foreach ($scope['roomAreas'] as $room) {
                            $roomName = $room['roomArea'];
                            $isCustom = !empty($room['isCustomMode']) ? 1 : 0;
                            $roomOrder++;

                            $stmt = $conn->prepare("INSERT INTO quotation_room_areas (work_scope_id, room_name, is_custom, room_order) VALUES (?, ?, ?, ?)");
                            $stmt->bind_param("isii", $scopeId, $roomName, $isCustom, $roomOrder);
                            $stmt->execute();
                            $roomId = $conn->insert_id;
                            $stmt->close();

                            // Process Sub Particulars
                            if (!empty($room['subParticulars']) && is_array($room['subParticulars'])) {
                                $itemOrder = 0;
                                foreach ($room['subParticulars'] as $item) {
                                    $desc = $item['description'];
                                    if (empty($desc))
                                        continue; // Skip empty items

                                    $unit = $item['unit'] ?? '';
                                    $qty = floatval($item['areaQty'] ?? 0);
                                    $rate = floatval($item['rate'] ?? 0);
                                    $amount = floatval($item['amount'] ?? 0);
                                    $remarks = $item['remarks'] ?? '';
                                    $itemOrder++;

                                    $stmt = $conn->prepare("INSERT INTO quotation_sub_items (room_area_id, description, quantity, unit, rate, amount, remarks, item_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
                                    $stmt->bind_param("isddddsi", $roomId, $desc, $qty, $unit, $rate, $amount, $remarks, $itemOrder);
                                    $stmt->execute();
                                    $stmt->close();
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    $conn->commit();
    echo json_encode(['success' => true, 'quotation_id' => $quotationId, 'message' => 'Quotation saved successfully']);

} catch (Exception $e) {
    if (isset($conn) && $conn->ping()) {
        $conn->rollback();
    }
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>