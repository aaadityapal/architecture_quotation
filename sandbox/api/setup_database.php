<?php
/**
 * Database Setup Script for Quotation Builder
 * Run this file once to create all necessary database tables
 */

require_once '../../admin/config.php';

try {
    $conn = getDBConnection();

    echo "<!DOCTYPE html>
    <html lang='en'>
    <head>
        <meta charset='UTF-8'>
        <meta name='viewport' content='width=device-width, initial-scale=1.0'>
        <title>Database Setup - Quotation Builder</title>
        <style>
            body {
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                max-width: 900px;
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
            .subtitle {
                color: #666;
                margin-bottom: 30px;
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
            .table-info {
                margin: 20px 0;
                padding: 15px;
                background: #f8f9fa;
                border-radius: 6px;
            }
            .table-name {
                font-weight: bold;
                color: #667eea;
                font-size: 18px;
            }
            .btn {
                display: inline-block;
                padding: 12px 24px;
                background: #667eea;
                color: white;
                text-decoration: none;
                border-radius: 6px;
                margin-top: 20px;
                transition: background 0.3s;
            }
            .btn:hover {
                background: #764ba2;
            }
        </style>
    </head>
    <body>
        <div class='container'>
            <h1>🗄️ Database Setup</h1>
            <p class='subtitle'>Quotation Builder - Database Schema Installation</p>";

    // Read SQL file
    $sql_file = __DIR__ . '/../database_schema.sql';

    if (!file_exists($sql_file)) {
        throw new Exception("SQL file not found: $sql_file");
    }

    $sql_content = file_get_contents($sql_file);

    // Split SQL statements
    $statements = array_filter(
        array_map('trim', explode(';', $sql_content)),
        function ($stmt) {
            return !empty($stmt) && !preg_match('/^--/', $stmt);
        }
    );

    echo "<div class='info'>📋 Found " . count($statements) . " SQL statements to execute</div>";

    $success_count = 0;
    $error_count = 0;

    foreach ($statements as $statement) {
        // Extract table name from CREATE TABLE statement
        if (preg_match('/CREATE TABLE.*?`(\w+)`/i', $statement, $matches)) {
            $table_name = $matches[1];

            echo "<div class='table-info'>";
            echo "<div class='table-name'>Creating table: $table_name</div>";

            try {
                if ($conn->query($statement)) {
                    echo "<div class='success'>✓ Table '$table_name' created successfully</div>";
                    $success_count++;
                } else {
                    throw new Exception($conn->error);
                }
            } catch (Exception $e) {
                if (strpos($e->getMessage(), 'already exists') !== false) {
                    echo "<div class='info'>ℹ️ Table '$table_name' already exists (skipped)</div>";
                } else {
                    echo "<div class='error'>✗ Error creating table '$table_name': " . $e->getMessage() . "</div>";
                    $error_count++;
                }
            }

            echo "</div>";
        }
    }

    echo "<hr style='margin: 30px 0; border: none; border-top: 2px solid #eee;'>";
    echo "<h2>📊 Summary</h2>";
    echo "<div class='success'>✓ Successfully created: $success_count tables</div>";

    if ($error_count > 0) {
        echo "<div class='error'>✗ Errors encountered: $error_count</div>";
    }

    // List all tables
    $result = $conn->query("SHOW TABLES LIKE 'quotation%'");
    $tables = [];
    while ($row = $result->fetch_array()) {
        $tables[] = $row[0];
    }

    echo "<div class='info'>";
    echo "<strong>📋 Database Tables Created:</strong><br>";
    echo "<ul style='margin: 10px 0; padding-left: 20px;'>";
    foreach ($tables as $table) {
        // Get row count
        $count_result = $conn->query("SELECT COUNT(*) as count FROM `$table`");
        $count = $count_result->fetch_assoc()['count'];
        echo "<li><strong>$table</strong> ($count records)</li>";
    }
    echo "</ul>";
    echo "</div>";

    echo "<a href='../index.html' class='btn'>🚀 Go to Quotation Builder</a>";

    echo "</div></body></html>";

    $conn->close();

} catch (Exception $e) {
    echo "<div class='error'><strong>Fatal Error:</strong> " . $e->getMessage() . "</div>";
    echo "</div></body></html>";
}
?>