<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'db.php';

// Get JSON POST data
$data = json_decode(file_get_contents("php://input"));

if (isset($data->sku) && isset($data->name) && isset($data->category) && isset($data->price) && isset($data->stock) && isset($data->status)) {
    try {
        $stmt = $pdo->prepare("INSERT INTO products (sku, name, category, price, stock, status) VALUES (?, ?, ?, ?, ?, ?)");
        $stmt->execute([
            $data->sku,
            $data->name,
            $data->category,
            $data->price,
            $data->stock,
            $data->status
        ]);
        
        echo json_encode(["success" => true, "message" => "Product added successfully"]);
    } catch(PDOException $e) {
        echo json_encode(["success" => false, "error" => "Database error: " . $e->getMessage()]);
    }
} else {
    echo json_encode(["success" => false, "error" => "Invalid input data"]);
}
?>
