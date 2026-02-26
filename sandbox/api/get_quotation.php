<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET');
header('Access-Control-Allow-Headers: Content-Type');

require_once '../../admin/config.php';

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    echo json_encode(['success' => false, 'message' => 'Only GET method is allowed']);
    exit();
}

try {
    $conn = getDBConnection();

    // Check if specific quotation ID is requested
    if (isset($_GET['id'])) {
        $quotation_id = intval($_GET['id']);

        // Get quotation details
        $stmt = $conn->prepare("SELECT * FROM quotations WHERE id = ?");
        $stmt->bind_param("i", $quotation_id);
        $stmt->execute();
        $result = $stmt->get_result();

        if ($result->num_rows === 0) {
            throw new Exception('Quotation not found');
        }

        $quotation = $result->fetch_assoc();

        // Get floors
        $stmt = $conn->prepare("SELECT * FROM quotation_floors WHERE quotation_id = ? ORDER BY floor_order ASC");
        $stmt->bind_param("i", $quotation_id);
        $stmt->execute();
        $floors_result = $stmt->get_result();

        $quotation['floors'] = [];

        while ($floor = $floors_result->fetch_assoc()) {
            $floor_id = $floor['id'];

            // Get work scopes for this floor
            $stmt2 = $conn->prepare("SELECT * FROM quotation_work_scopes WHERE floor_id = ? ORDER BY work_scope_order ASC");
            $stmt2->bind_param("i", $floor_id);
            $stmt2->execute();
            $work_scopes_result = $stmt2->get_result();

            $floor['workScopes'] = [];

            while ($work_scope = $work_scopes_result->fetch_assoc()) {
                $work_scope_id = $work_scope['id'];

                // Get Room Areas for this work scope
                $stmt3 = $conn->prepare("SELECT * FROM quotation_room_areas WHERE work_scope_id = ? ORDER BY room_order ASC");
                $stmt3->bind_param("i", $work_scope_id);
                $stmt3->execute();
                $room_areas_result = $stmt3->get_result();

                $work_scope['roomAreas'] = [];

                while ($room_area = $room_areas_result->fetch_assoc()) {
                    $room_area_id = $room_area['id'];

                    // Get sub items for this room area
                    $stmt4 = $conn->prepare("SELECT * FROM quotation_sub_items WHERE room_area_id = ? ORDER BY item_order ASC");
                    $stmt4->bind_param("i", $room_area_id);
                    $stmt4->execute();
                    $sub_items_result = $stmt4->get_result();

                    $room_area['subItems'] = [];

                    while ($sub_item = $sub_items_result->fetch_assoc()) {
                        // Use description as name for compatibility
                        $room_area['subItems'][] = [
                            'id' => $sub_item['id'],
                            'name' => $sub_item['description'],
                            'description' => $sub_item['description'],
                            'quantity' => floatval($sub_item['quantity']),
                            'unit' => $sub_item['unit'],
                            'rate' => floatval($sub_item['rate']),
                            'amount' => floatval($sub_item['amount']),
                            'remarks' => $sub_item['remarks']
                        ];
                    }
                    $stmt4->close();

                    $work_scope['roomAreas'][] = [
                        'id' => $room_area['id'],
                        'roomArea' => $room_area['room_name'],
                        'isCustomMode' => (bool) $room_area['is_custom'],
                        'subItems' => $room_area['subItems']
                    ];
                }
                $stmt3->close();

                $floor['workScopes'][] = [
                    'id' => $work_scope['id'],
                    'name' => $work_scope['work_scope_name'],
                    'roomAreas' => $work_scope['roomAreas']
                ];
            }
            $stmt2->close();

            $quotation['floors'][] = [
                'id' => $floor['id'],
                'name' => $floor['floor_name'],
                'workScopes' => $floor['workScopes']
            ];
        }

        $stmt->close();

        // Get files (unchanged)
        $stmt_files = $conn->prepare("SELECT * FROM quotation_files WHERE quotation_id = ? ORDER BY generated_at DESC");
        $stmt_files->bind_param("i", $quotation_id);
        $stmt_files->execute();
        $files_result = $stmt_files->get_result();
        $quotation['files'] = [];
        while ($file = $files_result->fetch_assoc()) {
            $quotation['files'][] = [
                'id' => $file['id'],
                'type' => $file['file_type'],
                'name' => $file['file_name'],
                'path' => $file['file_path'],
                'size' => $file['file_size'],
                'generated_at' => $file['generated_at']
            ];
        }
        $stmt_files->close();

        $conn->close();

        echo json_encode([
            'success' => true,
            'data' => $quotation
        ]);

    } else {
        // List view (unchanged)
        $limit = isset($_GET['limit']) ? intval($_GET['limit']) : 50;
        $offset = isset($_GET['offset']) ? intval($_GET['offset']) : 0;
        $status = isset($_GET['status']) ? $conn->real_escape_string($_GET['status']) : null;

        $where_clause = "";
        if ($status) {
            $where_clause = "WHERE status = '$status'";
        }

        $query = "SELECT id, reference_number, date, client_name, email, mobile, service_type, status, created_at, updated_at 
                  FROM quotations 
                  $where_clause 
                  ORDER BY created_at DESC 
                  LIMIT $limit OFFSET $offset";

        $result = $conn->query($query);

        $quotations = [];
        if ($result) {
            while ($row = $result->fetch_assoc()) {
                $quotations[] = $row;
            }
        }

        $count_query = "SELECT COUNT(*) as total FROM quotations $where_clause";
        $count_result = $conn->query($count_query);
        $total = $count_result ? $count_result->fetch_assoc()['total'] : 0;

        $conn->close();

        echo json_encode([
            'success' => true,
            'data' => $quotations,
            'total' => $total,
            'limit' => $limit,
            'offset' => $offset
        ]);
    }

} catch (Exception $e) {
    if (isset($conn)) {
        $conn->close();
    }
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
?>