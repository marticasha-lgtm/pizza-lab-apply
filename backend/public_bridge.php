<?php
/**
 * Pizza Lab — Публичен сървърен мост (Public Careers Bridge)
 * ----------------------------------------------------------
 * Стои на ОТДЕЛНИЯ публичен домейн (напр. https://karieri.pizzalab.bg/public_bridge.php).
 * Браузърът на кандидата говори САМО с този файл и НИКОГА не вижда адреса на MasterHub / HR.
 *
 * Конфигурация: създава се локален файл `bridge.config.php` (ИЗВЪН Git!) със:
 *   return [
 *     'hr_endpoint'   => 'https://<СКРИТ_ВЪТРЕШЕН_АДРЕС>/qr_receiver.php',
 *     'shared_secret' => '<64-символен случаен таен ключ>',
 *     'cache_ttl'     => 300, // 5 минути кеш за живия списък с обекти
 *   ];
 */

declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');

$configPath = __DIR__ . '/bridge.config.php';
if (!is_file($configPath)) {
    http_response_code(503);
    echo json_encode(['ok' => false, 'error' => 'Услугата все още се настройва.'], JSON_UNESCAPED_UNICODE);
    exit;
}
$cfg = require $configPath;
$hrEndpoint   = (string)($cfg['hr_endpoint'] ?? '');
$sharedSecret = (string)($cfg['shared_secret'] ?? '');
$cacheTtl     = max(60, (int)($cfg['cache_ttl'] ?? 300));

if ($hrEndpoint === '' || strlen($sharedSecret) < 32) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Невалидна сървърна конфигурация.'], JSON_UNESCAPED_UNICODE);
    exit;
}

function plBridgeSign(string $body, string $secret, int $ts): string {
    return hash_hmac('sha256', $ts . '.' . $body, $secret);
}

function plBridgeCallHr(string $endpoint, string $secret, string $action, array $payload): array {
    $ts = time();
    $body = json_encode(['action' => $action, 'data' => $payload], JSON_UNESCAPED_UNICODE);
    $sig = plBridgeSign($body, $secret, $ts);

    $ch = curl_init($endpoint);
    curl_setopt_array($ch, [
        CURLOPT_POST           => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 12,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_HTTPHEADER     => [
            'Content-Type: application/json; charset=utf-8',
            'X-PL-Bridge-Ts: ' . $ts,
            'X-PL-Bridge-Sig: ' . $sig,
        ],
        CURLOPT_POSTFIELDS     => $body,
    ]);
    $raw = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($raw === false || $code < 200 || $code >= 300) {
        return ['ok' => false, 'http' => $code];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : ['ok' => false];
}

function plBridgeRateLimit(string $key, int $maxCount, int $windowSec): bool {
    $dir = sys_get_temp_dir() . '/pl_apply_rl';
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    $file = $dir . '/' . hash('sha256', $key) . '.json';
    $now = time();
    $hits = [];
    if (is_file($file)) {
        $prev = json_decode((string)@file_get_contents($file), true);
        if (is_array($prev)) {
            $hits = array_values(array_filter($prev, fn($t) => is_int($t) && ($now - $t) < $windowSec));
        }
    }
    if (count($hits) >= $maxCount) return false;
    $hits[] = $now;
    @file_put_contents($file, json_encode($hits), LOCK_EX);
    return true;
}

$action = (string)($_GET['action'] ?? '');

// 1. GET ?action=stores -> Връща САМО публичните активни/предстоящи обекти от MasterHub (кеширано 5 мин.)
if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'stores') {
    $cacheFile = sys_get_temp_dir() . '/pl_public_stores_cache.json';
    if (is_file($cacheFile) && (time() - (int)filemtime($cacheFile)) < $cacheTtl) {
        echo (string)file_get_contents($cacheFile);
        exit;
    }
    $res = plBridgeCallHr($hrEndpoint, $sharedSecret, 'public_stores', []);
    if (!empty($res['ok']) && isset($res['cities']) && is_array($res['cities'])) {
        $out = json_encode(['ok' => true, 'cities' => $res['cities']], JSON_UNESCAPED_UNICODE);
        @file_put_contents($cacheFile, $out, LOCK_EX);
        echo $out;
        exit;
    }
    // Ако вътрешният сървър временно не отговаря, ползваме последния валиден кеш
    if (is_file($cacheFile)) {
        echo (string)file_get_contents($cacheFile);
        exit;
    }
    http_response_code(502);
    echo json_encode(['ok' => false, 'error' => 'Временно не може да се зареди списъкът с обекти.'], JSON_UNESCAPED_UNICODE);
    exit;
}

// 2. POST ?action=apply -> Приема кандидатурата, валидира, защитава от ботове и препраща към HR
if ($_SERVER['REQUEST_METHOD'] === 'POST' && $action === 'apply') {
    $ip = (string)($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    if (!plBridgeRateLimit('ip:' . $ip, 3, 3600)) {
        http_response_code(429);
        echo json_encode(['ok' => false, 'error' => 'Изпратени са твърде много заявки. Опитай отново по-късно.'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // Анти-бот honeypot (скрито поле `website`)
    if (trim((string)($_POST['website'] ?? '')) !== '') {
        echo json_encode(['ok' => true, 'ref' => 'PL-' . random_int(1000, 9999)], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $name  = trim((string)($_POST['name'] ?? ''));
    $phone = trim((string)($_POST['phone'] ?? ''));
    $age   = (int)($_POST['age'] ?? 0);
    $city  = trim((string)($_POST['city'] ?? ''));
    $gdpr  = (string)($_POST['gdpr'] ?? '') === '1';

    $digits = preg_replace('/\D+/', '', $phone);
    if (mb_strlen($name, 'UTF-8') < 3 || strlen($digits) < 9 || strlen($digits) > 13 || $age < 14 || $age > 80 || $city === '' || !$gdpr) {
        http_response_code(422);
        echo json_encode(['ok' => false, 'error' => 'Моля, попълни всички задължителни полета.'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // Лимит 1 заявка на 24 часа от същия телефон (предпазва от дублиран спам)
    $normPhone = preg_replace('/^(?:00359|359)/', '0', $digits);
    if (!plBridgeRateLimit('phone:' . $normPhone, 1, 86400)) {
        echo json_encode([
            'ok' => true,
            'duplicateToday' => true,
            'message' => 'Вече получихме кандидатурата ти днес — HR екипът ще се свърже с теб!'
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // Проверка на прикачените файлове (magic-byte MIME + макс 5 MB)
    $allowedPhoto = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    $allowedCv    = array_merge($allowedPhoto, [
        'application/pdf' => 'pdf',
        'application/msword' => 'doc',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document' => 'docx'
    ]);
    $maxBytes = 5 * 1024 * 1024;
    $finfo = new finfo(FILEINFO_MIME_TYPE);

    $readUpload = function (string $field, array $allowMap) use ($maxBytes, $finfo): ?array {
        if (empty($_FILES[$field]['tmp_name']) || (int)($_FILES[$field]['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            return null;
        }
        $size = (int)$_FILES[$field]['size'];
        if ($size <= 0 || $size > $maxBytes) {
            http_response_code(413);
            echo json_encode(['ok' => false, 'error' => 'Файлът надвишава лимита от 5 MB.'], JSON_UNESCAPED_UNICODE);
            exit;
        }
        $mime = (string)$finfo->file($_FILES[$field]['tmp_name']);
        if (!isset($allowMap[$mime])) {
            http_response_code(415);
            echo json_encode(['ok' => false, 'error' => 'Неподдържан формат на файл.'], JSON_UNESCAPED_UNICODE);
            exit;
        }
        return [
            'ext'     => $allowMap[$mime],
            'mime'    => $mime,
            'origName'=> mb_substr(basename((string)$_FILES[$field]['name']), 0, 120, 'UTF-8'),
            'b64'     => base64_encode((string)file_get_contents($_FILES[$field]['tmp_name'])),
        ];
    };

    $photo = $readUpload('photo', $allowedPhoto);
    $cv    = $readUpload('cv', $allowedCv);

    $payload = [
        'name'           => mb_substr($name, 0, 120, 'UTF-8'),
        'phone'          => mb_substr($phone, 0, 32, 'UTF-8'),
        'age'            => $age,
        'email'          => mb_substr(trim((string)($_POST['email'] ?? '')), 0, 120, 'UTF-8'),
        'city'           => mb_substr($city, 0, 60, 'UTF-8'),
        'anyStoreInCity' => (string)($_POST['anyStore'] ?? '1') === '1',
        'preferredSites' => array_slice(array_values(array_filter(array_map('trim', (array)($_POST['stores'] ?? [])))), 0, 10),
        'position'       => (string)($_POST['position'] ?? 'insider'),
        'workload'       => (string)($_POST['workload'] ?? '8h'),
        'shift'          => (string)($_POST['shift'] ?? 'any'),
        'startWhen'      => (string)($_POST['startWhen'] ?? 'now'),
        'startDate'      => (string)($_POST['startDate'] ?? ''),
        'experience'     => (string)($_POST['experience'] ?? 'none'),
        'experienceNote' => mb_substr(trim((string)($_POST['experienceNote'] ?? '')), 0, 800, 'UTF-8'),
        'referral'       => mb_substr(trim((string)($_POST['referral'] ?? '')), 0, 120, 'UTF-8'),
        'source'         => (string)($_POST['source'] ?? 'poster_store'),
        'gdpr'           => true,
        'photo'          => $photo,
        'cv'             => $cv,
    ];

    $res = plBridgeCallHr($hrEndpoint, $sharedSecret, 'submit_application', $payload);
    if (!empty($res['ok'])) {
        echo json_encode(['ok' => true, 'ref' => (string)($res['ref'] ?? 'PL-OK')], JSON_UNESCAPED_UNICODE);
        exit;
    }

    http_response_code(502);
    echo json_encode(['ok' => false, 'error' => 'Възникна временна грешка при изпращане. Опитай отново след минута.'], JSON_UNESCAPED_UNICODE);
    exit;
}

http_response_code(400);
echo json_encode(['ok' => false, 'error' => 'Невалидна заявка.'], JSON_UNESCAPED_UNICODE);
