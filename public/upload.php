<?php
/**
 * PHP Secure Image Uploader for Tyre Management System
 */

// Ganti * dengan nama domain aplikasi Anda saat Go-Live untuk keamanan maksimal.
// Contoh: header("Access-Control-Allow-Origin: https://tms.vbsystem.net");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-Upload-Secret");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(["success" => false, "error" => "Hanya menerima metode POST"]);
    exit();
}

$expectedSecret = "vbsystem_photo_secret_2026"; 

$headers = getallheaders();
$receivedSecret = "";
if (isset($headers['X-Upload-Secret'])) {
    $receivedSecret = $headers['X-Upload-Secret'];
} else if (isset($_POST['secret'])) {
    $receivedSecret = $_POST['secret'];
} else if (isset($_GET['secret'])) {
    $receivedSecret = $_GET['secret'];
}

if (empty($receivedSecret) || $receivedSecret !== $expectedSecret) {
    http_response_code(403);
    echo json_encode(["success" => false, "error" => "Akses Ditolak: Kode keamanan tidak cocok."]);
    exit();
}

$uploadDir = __DIR__ . '/tms_uploads/';
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

if (!isset($_FILES['photo']) || $_FILES['photo']['error'] !== UPLOAD_ERR_OK) {
    $errCode = isset($_FILES['photo']) ? $_FILES['photo']['error'] : 'FILE_NOT_SET';
    echo json_encode(["success" => false, "error" => "Berkas gambar tidak terdeteksi (Error: $errCode)."]);
    exit();
}

$fileTmp  = $_FILES['photo']['tmp_name'];
$fileName = $_FILES['photo']['name'];
$fileSize = $_FILES['photo']['size'];

$maxSizeInBytes = 5 * 1024 * 1024;
if ($fileSize > $maxSizeInBytes) {
    echo json_encode(["success" => false, "error" => "Maksimal ukuran file adalah 5 MB."]);
    exit();
}

$allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
if (!function_exists('finfo_open')) {
    $ext = strtolower(pathinfo($fileName, PATHINFO_EXTENSION));
    $allowedExts = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
    if (!in_array($ext, $allowedExts)) {
        echo json_encode(["success" => false, "error" => "Hanya diperbolehkan format JPG, PNG, WEBP, atau GIF."]);
        exit();
    }
} else {
    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    $mimeType = finfo_file($finfo, $fileTmp);
    finfo_close($finfo);

    if (!in_array($mimeType, $allowedTypes)) {
        echo json_encode(["success" => false, "error" => "Format file tidak didukung: $mimeType."]);
        exit();
    }
}

$origExtension = strtolower(pathinfo($fileName, PATHINFO_EXTENSION));
if (!in_array($origExtension, ['jpg', 'jpeg', 'png', 'webp', 'gif'])) {
    $origExtension = 'jpg';
}

$uniqueFileName = 'img_' . md5(uniqid(microtime(), true) . '_' . rand(1, 9999)) . '_' . time() . '.' . $origExtension;
$targetFilePath = $uploadDir . $uniqueFileName;

if (move_uploaded_file($fileTmp, $targetFilePath)) {
    $protocol = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? "https://" : "http://";
    $host = $_SERVER['HTTP_HOST'];
    
    $scriptName = $_SERVER['SCRIPT_NAME'];
    $dirName = dirname($scriptName);
    $dirPath = ($dirName === '/' || $dirName === '\\') ? '' : $dirName;
    
    $fileWebUrl = $protocol . $host . $dirPath . '/tms_uploads/' . $uniqueFileName;
    $fileWebUrl = preg_replace('/([^:])(\/{2,})/', '$1/', $fileWebUrl);

    echo json_encode([
        "success" => true,
        "url" => $fileWebUrl,
        "filename" => $uniqueFileName,
        "message" => "Foto berhasil diunggah."
    ]);
} else {
    echo json_encode(["success" => false, "error" => "Gagal memindahkan file. Periksa CHMOD folder 'tms_uploads/'."]);
}
?>
