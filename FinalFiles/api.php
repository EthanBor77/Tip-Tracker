<?php
header('Content-Type: application/json');
$c = require __DIR__ . '/config.php';
function out($d, $s = 200) { http_response_code($s); echo json_encode($d); exit; }

$in = json_decode(file_get_contents('php://input'), true) ?: [];
if (!hash_equals((string)$c['pin'], (string)($in['pin'] ?? ''))) out(['error' => 'Wrong PIN'], 401);

try {
  $db = new PDO("mysql:host={$c['host']};dbname={$c['name']};charset=utf8mb4", $c['user'], $c['pass'],
    [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
} catch (Exception $e) { out(['error' => 'Database connection failed'], 500); }

// Tables are created automatically the first time the site is used.
$db->exec("CREATE TABLE IF NOT EXISTS entries (
  work_date DATE PRIMARY KEY,
  venmo DECIMAL(8,2) NOT NULL DEFAULT 0,
  cash DECIMAL(8,2) NOT NULL DEFAULT 0,
  commission DECIMAL(8,2) NOT NULL DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
)");

$num = fn($k) => max(0, round((float)($in[$k] ?? 0), 2));
$date = $in['date'] ?? '';
$okDate = preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) && strtotime($date);

switch ($in['action'] ?? '') {
  case 'list':
    out(['entries' => $db->query("SELECT work_date, venmo, cash, commission FROM entries ORDER BY work_date")->fetchAll()]);
  case 'save':
    if (!$okDate) out(['error' => 'Invalid date'], 400);
    $db->prepare("INSERT INTO entries (work_date, venmo, cash, commission) VALUES (?,?,?,?)
      ON DUPLICATE KEY UPDATE venmo=VALUES(venmo), cash=VALUES(cash), commission=VALUES(commission)")
       ->execute([$date, $num('venmo'), $num('cash'), $num('commission')]);
    out(['ok' => true]);
  case 'delete':
    if (!$okDate) out(['error' => 'Invalid date'], 400);
    $db->prepare("DELETE FROM entries WHERE work_date=?")->execute([$date]);
    out(['ok' => true]);
  default: out(['error' => 'Unknown action'], 400);
}
