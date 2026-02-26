<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once '../../admin/config.php';

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'message' => 'Only POST method is allowed']);
    exit();
}

try {
    // Check if quotation_id is provided
    if (empty($_POST['quotation_id'])) {
        throw new Exception('Quotation ID is required');
    }

    $quotation_id = intval($_POST['quotation_id']);

    // Check if file is uploaded
    if (empty($_FILES['file'])) {
        throw new Exception('No file uploaded');
    }

    $file = $_FILES['file'];

    // Validate file upload
    if ($file['error'] !== UPLOAD_ERR_OK) {
        throw new Exception('File upload error: ' . $file['error']);
    }

    // Determine file type
    $file_extension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));

    if ($file_extension === 'pdf') {
        $file_type = 'pdf';
        $allowed_mime = ['application/pdf'];
    } elseif (in_array($file_extension, ['doc', 'docx'])) {
        $file_type = 'word';
        $allowed_mime = [
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        ];
    } else {
        throw new Exception('Invalid file type. Only PDF and Word documents are allowed');
    }

    // Validate MIME type
    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    $mime_type = finfo_file($finfo, $file['tmp_name']);
    finfo_close($finfo);

    // For Word documents, we accept text/html because we're creating HTML-based Word files
    if ($file_type === 'word') {
        $allowed_mime[] = 'text/html';
        $allowed_mime[] = 'text/plain';
    }

    if (!in_array($mime_type, $allowed_mime)) {
        throw new Exception('Invalid file MIME type: ' . $mime_type . '. Expected: ' . implode(', ', $allowed_mime));
    }

    // Create uploads directory if it doesn't exist
    // Changed to save inside sandbox/uploads/ for correct relative paths
    $upload_dir = __DIR__ . '/../uploads/quotations/';
    if (!file_exists($upload_dir)) {
        if (!mkdir($upload_dir, 0777, true)) {
            throw new Exception('Failed to create upload directory: ' . $upload_dir);
        }
        chmod($upload_dir, 0777);
    }

    // Check if directory is writable
    if (!is_writable($upload_dir)) {
        throw new Exception('Upload directory is not writable: ' . $upload_dir);
    }

    // Generate unique filename
    $timestamp = date('YmdHis');
    $unique_id = uniqid();
    $new_filename = "quotation_{$quotation_id}_{$file_type}_{$timestamp}_{$unique_id}.{$file_extension}";
    $file_path = $upload_dir . $new_filename;

    // Move uploaded file
    if (!move_uploaded_file($file['tmp_name'], $file_path)) {
        $error_msg = error_get_last();
        throw new Exception('Failed to save uploaded file. Error: ' . ($error_msg ? $error_msg['message'] : 'Unknown error') . ' | Path: ' . $file_path);
    }

    // Save file information to database
    $conn = getDBConnection();

    // Delete old file of same type for this quotation
    $stmt = $conn->prepare("SELECT file_path FROM quotation_files WHERE quotation_id = ? AND file_type = ?");
    $stmt->bind_param("is", $quotation_id, $file_type);
    $stmt->execute();
    $result = $stmt->get_result();

    while ($row = $result->fetch_assoc()) {
        $old_file = __DIR__ . '/../../' . $row['file_path'];
        if (file_exists($old_file)) {
            unlink($old_file);
        }
    }

    // Delete old database records
    $stmt = $conn->prepare("DELETE FROM quotation_files WHERE quotation_id = ? AND file_type = ?");
    $stmt->bind_param("is", $quotation_id, $file_type);
    $stmt->execute();

    // Insert new file record
    $relative_path = 'uploads/quotations/' . $new_filename;
    $file_size = filesize($file_path);

    $stmt = $conn->prepare("
        INSERT INTO quotation_files (quotation_id, file_type, file_name, file_path, file_size)
        VALUES (?, ?, ?, ?, ?)
    ");

    $stmt->bind_param("isssi", $quotation_id, $file_type, $new_filename, $relative_path, $file_size);

    if (!$stmt->execute()) {
        // Delete uploaded file if database insert fails
        unlink($file_path);
        throw new Exception('Failed to save file information: ' . $stmt->error);
    }

    $file_id = $conn->insert_id;

    $stmt->close();
    $conn->close();

    echo json_encode([
        'success' => true,
        'message' => 'File uploaded successfully',
        'file_id' => $file_id,
        'file_name' => $new_filename,
        'file_path' => $relative_path,
        'file_size' => $file_size,
        'file_type' => $file_type
    ]);

} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
?>