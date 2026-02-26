<?php
/**
 * Fix item_name column size issue
 * Run this file once to update the database
 */

require_once '../../admin/config.php';

try {
    $conn = getDBConnection();

    echo "<!DOCTYPE html>
    <html lang='en'>
    <head>
        <meta charset='UTF-8'>
        <meta name='viewport' content='width=device-width, initial-scale=1.0'>
        <title>Fix Database Column</title>
        <style>
            body {
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                max-width: 800px;
                margin: 50px auto;
                padding: 20px;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                min-height: 100vh;
            }
            .container {
                background: white;
                border-radius: 12px;
                padding: 40px;
                box-shadow: 0 10px 40px rgba(0,0,0,0.2);
            }
            h1 {
                color: #333;
                margin-bottom: 10px;
            }
            .success {
                background: #d4edda;
                color: #155724;
                padding: 12px 20px;
                border-radius: 6px;
                margin: 10px 0;
                border-left: 4px solid #28a745;
            }
            .error {
                background: #f8d7da;
                color: #721c24;
                padding: 12px 20px;
                border-radius: 6px;
                margin: 10px 0;
                border-left: 4px solid #dc3545;
            }
            .info {
                background: #d1ecf1;
                color: #0c5460;
                padding: 12px 20px;
                border-radius: 6px;
                margin: 10px 0;
                border-left: 4px solid #17a2b8;
            }
        </style>
    </head>
    <body>
        <div class='container'>
            <h1>🔧 Database Column Fix</h1>
            <p>Fixing item_name column size issue...</p>";

    // Run the ALTER TABLE command
    $sql = "ALTER TABLE `quotation_sub_items` MODIFY COLUMN `item_name` TEXT NOT NULL";

    if ($conn->query($sql)) {
        echo "<div class='success'>✓ Successfully updated item_name column to TEXT type!</div>";
        echo "<div class='info'>The column can now store longer descriptions with HTML formatting.</div>";
    } else {
        // Check if already TEXT
        $check_sql = "SHOW COLUMNS FROM quotation_sub_items LIKE 'item_name'";
        $result = $conn->query($check_sql);
        $column = $result->fetch_assoc();

        if (strpos($column['Type'], 'text') !== false) {
            echo "<div class='info'>ℹ️ Column is already TEXT type. No changes needed.</div>";
        } else {
            throw new Exception($conn->error);
        }
    }

    echo "<div class='success'>✓ Database is ready! You can now save quotations with longer descriptions.</div>";
    echo "<p><a href='../index.html' style='color: #667eea; text-decoration: none; font-weight: bold;'>← Back to Quotation Builder</a></p>";

    echo "</div></body></html>";

    $conn->close();

} catch (Exception $e) {
    echo "<div class='error'><strong>Error:</strong> " . $e->getMessage() . "</div>";
    echo "</div></body></html>";
}
?>