<?php
require_once '../../admin/config.php';

try {
    $conn = getDBConnection();

    // Check if unit column exists
    $result = $conn->query("SHOW COLUMNS FROM work_scope_descriptions LIKE 'unit'");
    if ($result->num_rows == 0) {
        // Add unit column
        // Default to 'Sqft' for existing records
        $sql = "ALTER TABLE work_scope_descriptions ADD COLUMN unit VARCHAR(50) NOT NULL DEFAULT 'Sqft' AFTER price_per_sqft";
        if ($conn->query($sql) === TRUE) {
            echo "Column 'unit' added successfully.";
        } else {
            throw new Exception("Error adding column: " . $conn->error);
        }
    } else {
        echo "Column 'unit' already exists.";
    }

} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
?>