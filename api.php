
<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

// --- আপনার ডাটাবেস ইনফরমেশন এখানে দিন ---
$host = "sql208.ezyro.com";
$db_user = "ezyro_41012371";
$db_pass = "102030";
$db_name = "ezyro_41012371_my_inventory";

$conn = new mysqli($host, $db_user, $db_pass, $db_name);

if ($conn->connect_error) {
    die(json_encode(["error" => "Connection failed: " . $conn->connect_error]));
}

$action = $_GET['action'] ?? '';

if ($action == 'load') {
    $key = $_GET['key'] ?? '';
    $stmt = $conn->prepare("SELECT content FROM inventory_storage WHERE id = ?");
    $stmt->bind_param("s", $key);
    $stmt->execute();
    $result = $stmt->get_result();
    if ($row = $result->fetch_assoc()) {
        echo $row['content'];
    } else {
        echo json_encode([]);
    }
    $stmt->close();
} 

else if ($action == 'save') {
    $data = json_decode(file_get_contents("php://input"), true);
    $key = $data['key'];
    $content = json_encode($data['content']);
    
    $stmt = $conn->prepare("REPLACE INTO inventory_storage (id, content) VALUES (?, ?)");
    $stmt->bind_param("ss", $key, $content);
    
    if ($stmt->execute()) {
        echo json_encode(["status" => "success"]);
    } else {
        echo json_encode(["status" => "error", "message" => $conn->error]);
    }
    $stmt->close();
}

$conn->close();
?>
