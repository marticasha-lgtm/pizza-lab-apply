<?php
/**
 * PizzaLab Кариери — Продукционен API приемник (/karieri/apply_api.php)
 * ---------------------------------------------------------------------
 * Стои в папка `karieri/` до основните файлове (`../db-config.php`, `../auth.php`,
 * `../stores_api.php`, `../hr_uploads/`).
 *
 * Поддържани действия:
 *   GET  apply_api.php?action=stores  -> Санитизиран публичен списък с обекти (5 мин. кеш)
 *   POST apply_api.php?action=apply   -> Анти-спам, MIME проверка, HR routing, запис в `qrApplications`
 *
 * ВАЖНО: Никога не връща HR имена, имейли, телефони, потребители или вътрешни предупреждения
 * обратно към браузъра на кандидата!
 */

declare(strict_types=1);

// За момента публичната QR форма се ползва само за обектите в София.
// Когато решите да включите и останалите градове от MasterHub, сменете на: []
const PL_APPLY_ALLOWED_CITIES = ['София'];

// ============================================================================
// ЧИСТИ ПОМОЩНИ ФУНКЦИИ (100% съвместими с MasterHub / pizza-lab-hub и тестваеми с CLI)
// ============================================================================

function plApplyNormalizePhone(string $raw): string {
    $digits = preg_replace('/\D+/', '', $raw) ?? '';
    if (strpos($digits, '00359') === 0) {
        $digits = '0' . substr($digits, 5);
    } elseif (strpos($digits, '359') === 0 && strlen($digits) >= 11) {
        $digits = '0' . substr($digits, 3);
    }
    return $digits;
}

function plApplySiteKey(array $store): string {
    $rawId = ltrim((string)($store['id'] ?? ''), '0');
    $padId = str_pad($rawId === '' ? '0' : $rawId, 2, '0', STR_PAD_LEFT);
    $short = trim((string)($store['short_name'] ?? ''));
    if ($short === '') {
        $name = trim((string)($store['name'] ?? ''));
        $short = preg_replace('/^\d+\s*[-–.]*\s*/u', '', $name) ?? $name;
        if ($short === '') $short = 'Обект ' . $padId;
    }
    return 'Lab' . $padId . '-' . $short;
}

/**
 * Санитизира списъка от loadAllStores() за публичната форма.
 * Връща САМО: id, storeCode, label, addr, status (за active и opening обекти).
 */
function plApplyBuildPublicStoresFeed(array $allStores, ?array $allowedCities = null): array {
    $allowed = $allowedCities ?? PL_APPLY_ALLOWED_CITIES;
    $allowedNorm = array_map(
        fn($c) => mb_strtolower(trim((string)$c), 'UTF-8'),
        $allowed
    );

    $byCity = [];
    foreach ($allStores as $s) {
        if (!is_array($s)) continue;
        $status = strtolower(trim((string)($s['status'] ?? 'active')));
        if (!in_array($status, ['active', 'opening'], true)) {
            continue;
        }
        $city = trim((string)($s['city'] ?? 'София'));
        if ($city === '') $city = 'София';
        if (!empty($allowedNorm) && !in_array(mb_strtolower($city, 'UTF-8'), $allowedNorm, true)) {
            continue;
        }
        $rawId = ltrim((string)($s['id'] ?? ''), '0');
        $padId = str_pad($rawId === '' ? '0' : $rawId, 2, '0', STR_PAD_LEFT);
        $siteKey = plApplySiteKey($s);
        $label = trim((string)($s['short_name'] ?? ''));
        if ($label === '') {
            $label = preg_replace('/^Lab\d+-/u', '', $siteKey) ?? $siteKey;
        }

        $byCity[$city][] = [
            'id'        => $siteKey,
            'storeCode' => $padId,
            'label'     => $label,
            'addr'      => trim((string)($s['address'] ?? '')),
            'status'    => $status,
        ];
    }

    $priority = ['София', 'Пловдив', 'Варна', 'Бургас', 'Стара Загора'];
    uksort($byCity, function (string $a, string $b) use ($priority): int {
        $ia = array_search($a, $priority, true);
        $ib = array_search($b, $priority, true);
        if ($ia !== false && $ib !== false) return $ia <=> $ib;
        if ($ia !== false) return -1;
        if ($ib !== false) return 1;
        return strcmp($a, $b);
    });

    $out = [];
    foreach ($byCity as $cityName => $stores) {
        $out[] = ['name' => $cityName, 'stores' => $stores];
    }
    return $out;
}

/**
 * Автоматично разпределение към отговорните HR профили (1:1 с getStoresForUser()).
 */
function plApplyRouteToHrs(array $app, array $allStores, array $allUsers): array {
    $hrUsers = array_values(array_filter($allUsers, function ($u): bool {
        if (!is_array($u)) return false;
        $role = strtolower(trim((string)($u['role'] ?? '')));
        return $role === 'hr' || ($role === 'supervisor' && !empty($u['has_hr_access']));
    }));

    $city = mb_strtolower(trim((string)($app['city'] ?? '')), 'UTF-8');
    $selected = is_array($app['preferredSites'] ?? null) ? $app['preferredSites'] : [];
    $anyStore = !empty($app['anyStoreInCity']) || empty($selected);

    $matchedStores = [];
    foreach ($allStores as $s) {
        if (!is_array($s)) continue;
        $status = strtolower(trim((string)($s['status'] ?? 'active')));
        if (!in_array($status, ['active', 'opening'], true)) continue;
        $siteKey = plApplySiteKey($s);
        $sCity = mb_strtolower(trim((string)($s['city'] ?? '')), 'UTF-8');

        if ($anyStore) {
            if ($city !== '' && $sCity === $city) $matchedStores[] = $s;
        } else {
            if (in_array($siteKey, $selected, true) || in_array((string)($s['name'] ?? ''), $selected, true)) {
                $matchedStores[] = $s;
            }
        }
    }

    $visible = [];
    foreach ($matchedStores as $s) {
        $hrRaw = trim((string)($s['hr'] ?? ''));
        $found = null;

        if ($hrRaw !== '' && mb_stripos($hrRaw, 'ресурси', 0, 'UTF-8') === false) {
            foreach ($hrUsers as $u) {
                $uname = trim((string)($u['username'] ?? ''));
                $fname = trim((string)($u['full_name'] ?? $u['name'] ?? ''));
                if ($uname !== '' && (
                    mb_stripos($hrRaw, $uname, 0, 'UTF-8') !== false ||
                    ($fname !== '' && (mb_stripos($hrRaw, $fname, 0, 'UTF-8') !== false || mb_stripos($fname, $hrRaw, 0, 'UTF-8') !== false))
                )) {
                    $found = $uname;
                    break;
                }
            }
        }

        // Fail-safe по град на HR профила (за нови обекти без попълнено поле hr)
        if ($found === null && $city !== '') {
            foreach ($hrUsers as $u) {
                $uCities = $u['cities'] ?? [];
                if (is_string($uCities)) {
                    $uCities = array_filter(array_map('trim', explode(',', $uCities)));
                }
                foreach ((array)$uCities as $uc) {
                    if (mb_strtolower(trim((string)$uc), 'UTF-8') === $city) {
                        $found = (string)($u['username'] ?? '');
                        break 2;
                    }
                }
            }
        }

        if ($found !== null && $found !== '' && !in_array($found, $visible, true)) {
            $visible[] = $found;
        }
    }

    if (empty($visible)) {
        return [
            'mode'         => 'unassigned_admin',
            'primaryHr'    => 'admin',
            'visibleToHrs' => ['admin'],
            'claimedBy'    => null,
            'needsClaim'   => false,
            'reason'       => 'Няма назначен HR за този нов обект/град — насочено автоматично към Админ.',
        ];
    }

    if (count($visible) === 1) {
        return [
            'mode'         => $anyStore ? 'city_single_hr' : 'direct_store_hr',
            'primaryHr'    => $visible[0],
            'visibleToHrs' => $visible,
            'claimedBy'    => $visible[0],
            'needsClaim'   => false,
            'reason'       => $anyStore
                ? ('Единствен отговорен HR за град ' . trim((string)($app['city'] ?? '')) . ' — насочено директно.')
                : 'Директно към отговорния HR за избрания обект.',
        ];
    }

    return [
        'mode'         => $anyStore ? 'city_shared_pool' : 'multi_store_shared',
        'primaryHr'    => $visible[0],
        'visibleToHrs' => $visible,
        'claimedBy'    => null,
        'needsClaim'   => true,
        'reason'       => 'Кандидатурата обхваща ' . count($visible) . ' HR профила — споделена с бутон „Поеми кандидата“.',
    ];
}

/**
 * Вътрешна проверка за дубликат / бивш служител / настоящ служител / предишен отказ.
 * ВНИМАНИЕ: Резултатът се записва САМО за HR и НИКОГА не се връща на кандидата!
 *
 * @param array{candidates?:array,hires?:array,archive?:array,qrApplications?:array} $existingDocs
 */
function plApplyCheckPriorRecords(string $normPhone, array $existingDocs, ?int $nowTs = null): array {
    $warnings = [];
    if ($normPhone === '') return $warnings;
    $now = $nowTs ?? time();

    foreach ((array)($existingDocs['candidates'] ?? []) as $c) {
        if (!is_array($c)) continue;
        if (plApplyNormalizePhone((string)($c['phone'] ?? '')) !== $normPhone) continue;
        $status = mb_strtolower(trim((string)($c['status'] ?? '')), 'UTF-8');
        if (mb_strpos($status, 'неподходящ') !== false || mb_strpos($status, 'отхвърл') !== false || mb_strpos($status, 'не се яви') !== false) {
            $warnings[] = [
                'level'  => 'danger',
                'label'  => 'Отбелязан „Неподходящ“ преди',
                'detail' => trim((string)($c['site'] ?? '')) . ': ' . trim((string)($c['status'] ?? '')),
            ];
        }
    }

    foreach ((array)($existingDocs['hires'] ?? []) as $h) {
        if (!is_array($h)) continue;
        if (plApplyNormalizePhone((string)($h['phone'] ?? '')) !== $normPhone) continue;
        $warnings[] = [
            'level'  => 'info',
            'label'  => 'Настоящ служител / обучение',
            'detail' => 'Обект: ' . trim((string)($h['site'] ?? '—')) . ' (' . trim((string)($h['status'] ?? 'активен')) . ')',
        ];
    }

    foreach ((array)($existingDocs['archive'] ?? []) as $a) {
        if (!is_array($a)) continue;
        if (plApplyNormalizePhone((string)($a['phone'] ?? '')) !== $normPhone) continue;
        $warnings[] = [
            'level'  => 'warn',
            'label'  => 'Бивш служител / архив',
            'detail' => trim((string)($a['site'] ?? '')) . ($a['reason'] ?? '' ? (': ' . trim((string)$a['reason'])) : ''),
        ];
    }

    foreach ((array)($existingDocs['qrApplications'] ?? []) as $q) {
        if (!is_array($q)) continue;
        $qp = plApplyNormalizePhone((string)($q['payload']['phone'] ?? $q['phone'] ?? ''));
        if ($qp !== $normPhone) continue;
        $createdAtMs = (int)($q['createdAtMs'] ?? 0);
        if ($createdAtMs > 0 && ($now - (int)floor($createdAtMs / 1000)) < 14 * 86400) {
            $warnings[] = [
                'level'  => 'warn',
                'label'  => 'Дублирана кандидатура (<14 дни)',
                'detail' => 'Вече е пуснал заявка ' . (string)($q['ref'] ?? '') . ' (' . trim((string)($q['payload']['site'] ?? '')) . ').',
            ];
            break;
        }
    }

    return $warnings;
}

function plApplyValidateInput(array $post, ?array $allowedCities = null): array {
    $errors = [];
    $name = trim((string)($post['name'] ?? ''));
    $phone = trim((string)($post['phone'] ?? ''));
    $normPhone = plApplyNormalizePhone($phone);
    $age = (int)($post['age'] ?? 0);
    $city = trim((string)($post['city'] ?? ''));
    $gdpr = (string)($post['gdpr'] ?? '') === '1';
    $anyStore = (string)($post['anyStore'] ?? '1') === '1';
    $stores = array_slice(array_values(array_filter(array_map('trim', (array)($post['stores'] ?? [])))), 0, 10);

    $allowed = $allowedCities ?? PL_APPLY_ALLOWED_CITIES;
    if ($city === '' && count($allowed) === 1) {
        $city = (string)$allowed[0];
    }

    if (mb_strlen($name, 'UTF-8') < 3) $errors[] = 'Въведи име и фамилия.';
    if (strlen($normPhone) < 9 || strlen($normPhone) > 13) $errors[] = 'Въведи валиден мобилен телефон.';
    if ($age < 14 || $age > 80) $errors[] = 'Въведи валидна възраст (14–80).';
    if ($city === '') {
        $errors[] = 'Избери град.';
    } elseif (!empty($allowed)) {
        $allowedNorm = array_map(fn($c) => mb_strtolower(trim((string)$c), 'UTF-8'), $allowed);
        if (!in_array(mb_strtolower($city, 'UTF-8'), $allowedNorm, true)) {
            $errors[] = 'В момента приемаме онлайн кандидатури само за: ' . implode(', ', $allowed) . '.';
        }
    }
    if (!$anyStore && empty($stores)) $errors[] = 'Избери обект или „Няма значение“.';
    if (!$gdpr) $errors[] = 'Необходимо е съгласие за обработка на личните данни.';

    $allowedPositions = ['insider', 'manager'];
    $allowedWorkloads = ['8h', '6h', '4h', 'weekend', 'flex'];
    $allowedShifts    = ['morning', 'evening', 'rotate', 'any'];
    $allowedStarts    = ['now', 'week', 'month', 'date'];
    $allowedExp       = ['none', 'service', 'kitchen', 'lead'];
    $allowedSources   = ['poster_store', 'instagram_tiktok', 'facebook', 'friend', 'flyer_ad'];

    $pick = fn(string $key, array $allowed, string $fallback): string =>
        in_array((string)($post[$key] ?? ''), $allowed, true) ? (string)$post[$key] : $fallback;

    $trackingRaw = trim((string)($post['trackingCode'] ?? ''));
    $trackingClean = preg_replace('/[^a-zA-Z0-9_-]/', '', $trackingRaw) ?? '';

    $clean = [
        'name'           => mb_substr($name, 0, 120, 'UTF-8'),
        'phone'          => mb_substr($phone, 0, 32, 'UTF-8'),
        'normPhone'      => $normPhone,
        'age'            => $age,
        'email'          => mb_substr(trim((string)($post['email'] ?? '')), 0, 120, 'UTF-8'),
        'city'           => mb_substr($city, 0, 60, 'UTF-8'),
        'anyStoreInCity' => $anyStore,
        'preferredSites' => $anyStore ? [] : $stores,
        'position'       => $pick('position', $allowedPositions, 'insider'),
        'workload'       => $pick('workload', $allowedWorkloads, '8h'),
        'shift'          => $pick('shift', $allowedShifts, 'any'),
        'startWhen'      => $pick('startWhen', $allowedStarts, 'now'),
        'startDate'      => mb_substr(trim((string)($post['startDate'] ?? '')), 0, 20, 'UTF-8'),
        'experience'     => $pick('experience', $allowedExp, 'none'),
        'experienceNote' => mb_substr(trim((string)($post['experienceNote'] ?? '')), 0, 800, 'UTF-8'),
        'referral'       => mb_substr(trim((string)($post['referral'] ?? '')), 0, 120, 'UTF-8'),
        'source'         => $pick('source', $allowedSources, 'poster_store'),
        'trackingCode'   => substr($trackingClean, 0, 40),
    ];

    return ['ok' => empty($errors), 'errors' => $errors, 'data' => $clean];
}

// ============================================================================
// HTTP ОБРАБОТКА (изключена при unit тестове с PL_APPLY_API_TEST)
// ============================================================================

if (!defined('PL_APPLY_API_TEST')) {
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: same-origin');

    $respond = function (int $status, array $body): void {
        http_response_code($status);
        echo json_encode($body, JSON_UNESCAPED_UNICODE);
        exit;
    };

    $rateLimit = function (string $key, int $maxCount, int $windowSec): bool {
        $dir = sys_get_temp_dir() . '/pl_karieri_rl';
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
    };

    $parentDir = dirname(__DIR__);
    $dbCfgPath = $parentDir . '/db-config.php';
    $authPath  = $parentDir . '/auth.php';
    $storePath = $parentDir . '/stores_api.php';

    if (!is_file($dbCfgPath) || !is_file($authPath) || !is_file($storePath)) {
        $respond(503, ['ok' => false, 'error' => 'Услугата все още не е свързана с основната система.']);
    }

    if (!defined('PL_HR_API')) define('PL_HR_API', true);
    $config = require $dbCfgPath;
    require_once $authPath;
    require_once $storePath;

    $action = (string)($_GET['action'] ?? '');

    // 1. GET ?action=stores — живи активни + opening обекти от MasterHub (5 мин. кеш)
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'stores') {
        $cacheFile = sys_get_temp_dir() . '/pl_karieri_stores_cache.json';
        if (is_file($cacheFile) && (time() - (int)filemtime($cacheFile)) < 300) {
            echo (string)file_get_contents($cacheFile);
            exit;
        }
        $allStores = function_exists('loadAllStores') ? (array)loadAllStores() : [];
        $cities = plApplyBuildPublicStoresFeed($allStores);
        $out = json_encode(['ok' => true, 'cities' => $cities], JSON_UNESCAPED_UNICODE);
        @file_put_contents($cacheFile, $out, LOCK_EX);
        echo $out;
        exit;
    }

    // 2. POST ?action=apply — запис в `qrApplications` с автоматичен HR routing
    if ($_SERVER['REQUEST_METHOD'] === 'POST' && $action === 'apply') {
        $ip = (string)($_SERVER['REMOTE_ADDR'] ?? 'unknown');
        if (!$rateLimit('ip:' . $ip, 3, 3600)) {
            $respond(429, ['ok' => false, 'error' => 'Изпратени са твърде много заявки. Опитай отново по-късно.']);
        }

        // Анти-бот honeypot или нереално бързо попълване (< 2.5 сек.)
        $elapsedMs = (int)($_POST['elapsedMs'] ?? 0);
        if (trim((string)($_POST['website'] ?? '')) !== '' || ($elapsedMs > 0 && $elapsedMs < 2500)) {
            $respond(200, ['ok' => true, 'ref' => 'PL-' . random_int(1000, 9999)]);
        }

        $validated = plApplyValidateInput($_POST);
        if (!$validated['ok']) {
            $respond(422, ['ok' => false, 'error' => $validated['errors'][0] ?? 'Невалидни данни.']);
        }
        $d = $validated['data'];

        // Лимит 1 заявка на 24 ч. от същия телефон
        if (!$rateLimit('phone:' . $d['normPhone'], 1, 86400)) {
            $respond(200, [
                'ok'             => true,
                'duplicateToday' => true,
                'message'        => 'Вече получихме кандидатурата ти днес — HR екипът ще се свърже с теб!',
            ]);
        }

        // Проверка и запис на качените файлове (magic-byte MIME + макс 5 MB)
        $allowedPhoto = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
        $allowedCv = array_merge($allowedPhoto, [
            'application/pdf' => 'pdf',
            'application/msword' => 'doc',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document' => 'docx',
        ]);
        $uploadDir = $parentDir . '/hr_uploads/qr_apply';
        if (!is_dir($uploadDir)) @mkdir($uploadDir, 0750, true);
        $htaccessPath = $uploadDir . '/.htaccess';
        if (!is_file($htaccessPath)) {
            @file_put_contents(
                $htaccessPath,
                "Options -Indexes\n<IfModule mod_authz_core.c>\n    Require all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n    Order allow,deny\n    Deny from all\n</IfModule>\n<FilesMatch \"\\.(php|phtml|php5|php7|php8|phar)$\">\n    Deny from all\n</FilesMatch>\n"
            );
        }

        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $saveUpload = function (string $field, array $allowMap, string $prefix) use ($uploadDir, $finfo, $respond): ?array {
            if (empty($_FILES[$field]['tmp_name']) || (int)($_FILES[$field]['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
                return null;
            }
            $size = (int)$_FILES[$field]['size'];
            if ($size <= 0 || $size > 5 * 1024 * 1024) {
                $respond(413, ['ok' => false, 'error' => 'Файлът надвишава лимита от 5 MB.']);
            }
            $mime = (string)$finfo->file($_FILES[$field]['tmp_name']);
            if (!isset($allowMap[$mime])) {
                $respond(415, ['ok' => false, 'error' => 'Неподдържан формат на файл.']);
            }
            $storedName = $prefix . '_' . bin2hex(random_bytes(16)) . '.' . $allowMap[$mime];
            if (!@move_uploaded_file($_FILES[$field]['tmp_name'], $uploadDir . '/' . $storedName)) {
                $respond(500, ['ok' => false, 'error' => 'Грешка при запазване на прикачения файл.']);
            }
            return [
                'file'     => $storedName,
                'origName' => mb_substr(basename((string)$_FILES[$field]['name']), 0, 120, 'UTF-8'),
                'mime'     => $mime,
                'size'     => $size,
            ];
        };

        $photoInfo = $saveUpload('photo', $allowedPhoto, 'qr_photo');
        $cvInfo    = $saveUpload('cv', $allowedCv, 'qr_cv');

        // Връзка с MySQL базата (`docs` таблица, точно като api.php)
        try {
            $pdo = new PDO(
                'mysql:host=' . $config['host'] . ';dbname=' . $config['name'] . ';charset=utf8mb4',
                $config['user'],
                $config['pass'],
                [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
            );
        } catch (Throwable $e) {
            error_log('QR apply DB connect error: ' . $e->getMessage());
            $respond(500, ['ok' => false, 'error' => 'Временна грешка при връзка с базата данни.']);
        }

        // Четем текущите HR колекции само за вътрешна проверка за дубликати/бивш персонал
        $existingDocs = ['candidates' => [], 'hires' => [], 'archive' => [], 'qrApplications' => []];
        try {
            $st = $pdo->query("SELECT collection, data FROM docs WHERE collection IN ('candidates','hires','archive','qrApplications')");
            foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $row) {
                $decoded = json_decode((string)$row['data'], true);
                if (is_array($decoded) && isset($existingDocs[$row['collection']])) {
                    $existingDocs[$row['collection']][] = $decoded;
                }
            }
        } catch (Throwable $e) {
            error_log('QR apply prior-check error: ' . $e->getMessage());
        }

        $allStores = function_exists('loadAllStores') ? (array)loadAllStores() : [];
        $allUsers  = function_exists('loadAllUsers') ? (array)loadAllUsers() : [];

        $routing  = plApplyRouteToHrs($d, $allStores, $allUsers);
        $warnings = plApplyCheckPriorRecords($d['normPhone'], $existingDocs);

        $posLabels = ['insider' => 'Инсайдър (пицар / каса)', 'manager' => 'Отговорник / Управител'];
        $wlLabels  = ['8h' => '8 часа', '6h' => '6 часа', '4h' => '4 часа', 'weekend' => 'Уикенди', 'flex' => 'Гъвкаво'];
        $shLabels  = ['morning' => 'Сутрешни', 'evening' => 'Вечерни', 'rotate' => 'Редуване', 'any' => 'Без значение'];
        $stLabels  = ['now' => 'Веднага', 'week' => 'До 1 седмица', 'month' => 'До 1 месец', 'date' => 'от ' . $d['startDate']];
        $exLabels  = ['none' => 'Без опит', 'service' => 'Обслужване / Каса', 'kitchen' => 'Кухня / Пицария', 'lead' => 'Ръководен опит'];
        $srcLabels = ['poster_store' => 'Плакат в обект', 'instagram_tiktok' => 'Instagram / TikTok', 'facebook' => 'Facebook', 'friend' => 'Приятел / колега', 'flyer_ad' => 'Флаер / реклама'];

        $primarySite = $d['anyStoreInCity'] || empty($d['preferredSites'])
            ? ('Всеки обект (' . $d['city'] . ')')
            : $d['preferredSites'][0];

        $noteParts = [
            'Позиция: ' . ($posLabels[$d['position']] ?? $d['position']),
            'Договор: ' . ($wlLabels[$d['workload']] ?? $d['workload']),
            'Смяна: ' . ($shLabels[$d['shift']] ?? $d['shift']),
            'Старт: ' . ($stLabels[$d['startWhen']] ?? $d['startWhen']),
            'Опит: ' . ($exLabels[$d['experience']] ?? $d['experience']),
        ];
        if (count($d['preferredSites']) > 1) {
            $noteParts[] = 'Други обекти: ' . implode(', ', array_slice($d['preferredSites'], 1));
        }
        if ($d['experienceNote'] !== '') $noteParts[] = 'Детайли: ' . $d['experienceNote'];
        if ($d['referral'] !== '') $noteParts[] = 'Препоръка: ' . $d['referral'];

        $refCode = 'PL-' . random_int(1000, 9999);
        $entryId = 'qr_' . bin2hex(random_bytes(8));
        $nowMs   = (int)round(microtime(true) * 1000);

        $entry = [
            'id'           => $entryId,
            'ref'          => $refCode,
            'inboxStatus'  => 'new',
            'rejectReason' => '',
            'routing'      => $routing,
            'warnings'     => $warnings,
            'files'        => [
                'photo' => $photoInfo,
                'cv'    => $cvInfo,
            ],
            'payload'      => [
                'name'           => $d['name'],
                'phone'          => $d['phone'],
                'age'            => $d['age'],
                'email'          => $d['email'],
                'city'           => $d['city'],
                'site'           => $primarySite,
                'preferredSites' => $d['preferredSites'],
                'anyStoreInCity' => $d['anyStoreInCity'],
                'source'         => 'QR · ' . ($srcLabels[$d['source']] ?? 'Универсален QR'),
                'status'         => 'За интервю',
                'notes'          => implode(' | ', $noteParts),
                'createdAt'      => gmdate('c'),
                'qrApplication'  => [
                    'position'        => $d['position'],
                    'positionLabel'   => $posLabels[$d['position']] ?? $d['position'],
                    'workload'        => $d['workload'],
                    'workloadLabel'   => $wlLabels[$d['workload']] ?? $d['workload'],
                    'shift'           => $d['shift'],
                    'shiftLabel'      => $shLabels[$d['shift']] ?? $d['shift'],
                    'startWhen'       => $d['startWhen'],
                    'startDate'       => $d['startWhen'] === 'date' ? $d['startDate'] : '',
                    'startLabel'      => $stLabels[$d['startWhen']] ?? $d['startWhen'],
                    'experience'      => $d['experience'],
                    'experienceLabel' => $exLabels[$d['experience']] ?? $d['experience'],
                    'experienceNote'  => $d['experienceNote'],
                    'referral'        => $d['referral'],
                    'hearAbout'       => $d['source'],
                    'trackingCode'    => $d['trackingCode'],
                    'hasPhoto'        => $photoInfo !== null,
                    'photoName'       => $photoInfo ? $photoInfo['origName'] : '',
                    'hasCv'           => $cvInfo !== null,
                    'cvName'          => $cvInfo ? $cvInfo['origName'] : '',
                    'gdprAccepted'    => true,
                    'under18'         => $d['age'] < 18,
                    'designVariant'   => '4steps',
                ],
            ],
            'createdAtMs'  => $nowMs,
        ];

        try {
            $ins = $pdo->prepare('INSERT INTO docs (collection, id, data) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE data = VALUES(data), updated_at = CURRENT_TIMESTAMP');
            $ins->execute(['qrApplications', $entryId, json_encode($entry, JSON_UNESCAPED_UNICODE)]);
        } catch (Throwable $e) {
            error_log('QR apply DB insert error: ' . $e->getMessage());
            $respond(500, ['ok' => false, 'error' => 'Възникна грешка при запис на кандидатурата.']);
        }

        // Към кандидата връщаме САМО потвърждение и номер на заявка!
        $respond(200, ['ok' => true, 'ref' => $refCode]);
    }

    $respond(400, ['ok' => false, 'error' => 'Невалидна заявка.']);
}
