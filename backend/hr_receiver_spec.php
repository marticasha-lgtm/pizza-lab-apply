<?php
/**
 * Pizza Lab — Вътрешен HR приемник (Blueprint за бъдещо вграждане към MasterHub / HR)
 * ------------------------------------------------------------------------------------
 * ВНИМАНИЕ: Този файл НЕ е вграден в продукционната HR система все още!
 * Стои тук като готова спецификация за момента, в който Мартин каже „вгради го в HR“.
 *
 * Какво прави на вътрешния сървър:
 *  1. Проверява HMAC-SHA256 подписа (X-PL-Bridge-Ts + X-PL-Bridge-Sig, прозорец ±300 сек.).
 *  2. При `action = "public_stores"`:
 *     - Вика `loadAllStores()` от `stores_api.php` (взима всички активни + нови `opening` обекти).
 *     - Връща САМО публичните полета `{ id, storeCode, label, addr, city, status }` групирани по град.
 *     - НИКОГА не връща `hr`, `supervisor`, `email`, `phone` или потребители!
 *  3. При `action = "submit_application"`:
 *     - Вика `loadAllStores()` и `loadAllUsers()` -> изчислява точния отговорен HR профил(и)
 *       по същата логика като `getStoresForUser()` в `stores_api.php`:
 *         * 1 обект -> директно при неговия HR (`oer_stores.hr`)
 *         * няколко обекта с различни HR -> споделено между тях с `needsClaim = true`
 *         * град + "Няма значение" -> към всички HR за този град (`needsClaim = count > 1`)
 *         * нов обект без HR -> fallback по `user.cities`, после към `admin` (нула загубени!)
 *     - Прави вътрешна проверка за дубликати / бивши служители / отхвърлени в `candidates` и `archive`
 *       (видима САМО в HR, никога не се връща на кандидата!).
 *     - Записва снимката и CV-то със случайно 32-символно hex име в защитена папка `hr_uploads/qr_apply/`
 *       (с `.htaccess` `Require all denied`, отваря се само през логната HR сесия).
 *     - Записва заявката в нова колекция `qrApplications` (входяща кутия „Нови от QR“) и връща само `{ ok: true, ref: "PL-XXXX" }`.
 */

declare(strict_types=1);

function plVerifyBridgeSignature(string $rawBody, string $secret): bool {
    $ts  = (int)($_SERVER['HTTP_X_PL_BRIDGE_TS'] ?? 0);
    $sig = (string)($_SERVER['HTTP_X_PL_BRIDGE_SIG'] ?? '');
    if ($ts <= 0 || abs(time() - $ts) > 300 || $sig === '') {
        return false;
    }
    $expected = hash_hmac('sha256', $ts . '.' . $rawBody, $secret);
    return hash_equals($expected, $sig);
}

/**
 * Санитизира обектите от `loadAllStores()` за публичната форма (нула вътрешни данни).
 */
function plBuildPublicStoresFeed(array $allStores): array {
    $byCity = [];
    foreach ($allStores as $s) {
        $status = strtolower(trim((string)($s['status'] ?? 'active')));
        if (!in_array($status, ['active', 'opening'], true)) {
            continue;
        }
        $city = trim((string)($s['city'] ?? 'София'));
        if ($city === '') $city = 'София';
        $padId = str_pad(ltrim((string)($s['id'] ?? ''), '0'), 2, '0', STR_PAD_LEFT);
        $short = trim((string)($s['short_name'] ?? $s['name'] ?? ("Обект " . $padId)));
        $siteKey = 'Lab' . $padId . '-' . $short;

        $byCity[$city][] = [
            'id'        => $siteKey,
            'storeCode' => $padId,
            'label'     => $short,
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
 * Определя кои HR профили отговарят за кандидатурата по живите данни на MasterHub.
 * Огледално на `getStoresForUser()` в `stores_api.php`.
 */
function plRouteApplicationToHrs(array $app, array $allStores, array $allUsers): array {
    $hrUsers = array_values(array_filter($allUsers, function ($u) {
        $role = strtolower(trim((string)($u['role'] ?? '')));
        return $role === 'hr' || ($role === 'supervisor' && !empty($u['has_hr_access']));
    }));

    $city = mb_strtolower(trim((string)($app['city'] ?? '')), 'UTF-8');
    $selected = is_array($app['preferredSites'] ?? null) ? $app['preferredSites'] : [];
    $anyStore = !empty($app['anyStoreInCity']) || empty($selected);

    $matchedStores = [];
    foreach ($allStores as $s) {
        $status = strtolower(trim((string)($s['status'] ?? 'active')));
        if (!in_array($status, ['active', 'opening'], true)) continue;
        $padId = str_pad(ltrim((string)($s['id'] ?? ''), '0'), 2, '0', STR_PAD_LEFT);
        $short = trim((string)($s['short_name'] ?? ''));
        $siteKey = 'Lab' . $padId . '-' . $short;
        $sCity = mb_strtolower(trim((string)($s['city'] ?? '')), 'UTF-8');

        if ($anyStore) {
            if ($sCity === $city) $matchedStores[] = $s;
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
                if ($uname !== '' && (mb_stripos($hrRaw, $uname, 0, 'UTF-8') !== false || ($fname !== '' && (mb_stripos($hrRaw, $fname, 0, 'UTF-8') !== false || mb_stripos($fname, $hrRaw, 0, 'UTF-8') !== false)))) {
                    $found = $uname;
                    break;
                }
            }
        }

        // Fail-safe по град на HR профила (за нови обекти без попълнено поле hr)
        if ($found === null && $city !== '') {
            foreach ($hrUsers as $u) {
                $uCities = $u['cities'] ?? [];
                if (is_string($uCities)) $uCities = array_filter(array_map('trim', explode(',', $uCities)));
                foreach ((array)$uCities as $uc) {
                    if (mb_strtolower(trim((string)$uc), 'UTF-8') === $city) {
                        $found = (string)$u['username'];
                        break 2;
                    }
                }
            }
        }

        if ($found !== null && !in_array($found, $visible, true)) {
            $visible[] = $found;
        }
    }

    if (empty($visible)) {
        return ['mode' => 'unassigned_admin', 'primaryHr' => 'admin', 'visibleToHrs' => ['admin'], 'claimedBy' => null, 'needsClaim' => false];
    }
    if (count($visible) === 1) {
        return ['mode' => $anyStore ? 'city_single_hr' : 'direct_store_hr', 'primaryHr' => $visible[0], 'visibleToHrs' => $visible, 'claimedBy' => $visible[0], 'needsClaim' => false];
    }
    return ['mode' => $anyStore ? 'city_shared_pool' : 'multi_store_shared', 'primaryHr' => $visible[0], 'visibleToHrs' => $visible, 'claimedBy' => null, 'needsClaim' => true];
}
