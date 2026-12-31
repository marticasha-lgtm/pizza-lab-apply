// ============================================================================
// Pizza Lab Apply — Логика за динамични обекти от MasterHub, разпределение по
// HR профили (1:1 с getStoresForUser в stores_api.php) и проверка за дубликати
// ============================================================================
(function () {
  "use strict";

  const MASTERHUB_STORES_KEY = "pl_apply_sim_masterhub_stores_v1";
  const HR_INBOX_KEY = "pl_apply_hr_inbox_v2";
  const HR_CANDIDATES_KEY = "pl_apply_hr_candidates_v2";

  // Демонстрационни HR профили (при вграждане идват динамично от auth.php -> loadAllUsers())
  const DEMO_HR_PROFILES = [
    { username: "admin", fullName: "Админ (всички обекти)", role: "admin", cities: [] },
    { username: "hr_sofia_west", fullName: "HR София – Запад и Център", role: "hr", cities: ["София"] },
    { username: "hr_sofia_east", fullName: "HR София – Изток и Юг", role: "hr", cities: ["София"] },
    { username: "hr_plovdiv", fullName: "HR Пловдив и Стара Загора", role: "hr", cities: ["Пловдив", "Стара Загора"] },
    { username: "hr_sea", fullName: "HR Варна и Бургас", role: "hr", cities: ["Варна", "Бургас"] }
  ];

  // Демонстрационна история в HR (за тест на автоматичната проверка за дубликати и бивши служители)
  const DEMO_PRIOR_RECORDS = [
    { phone: "0888111222", name: "Георги Димитров", kind: "rejected", site: "Lab11-Парадайс", date: "2026-11-18", reason: "Не се яви на интервю два пъти" },
    { phone: "0899333444", name: "Петър Стоянов", kind: "former_staff", site: "Lab02-Дъ Мол", date: "2026-08-01", reason: "Напуснал по взаимно съгласие (работил 8 мес.)" },
    { phone: "0877555666", name: "Николай Василев", kind: "active_staff", site: "Lab05-Графа", date: "2025-05-10", reason: "Действащ служител в обект Lab05-Графа" }
  ];

  // Базови обекти (симулация на таблица oer_stores от MasterHub -> stores_api.php)
  // Забележка: Полето `hr` стои САМО на сървъра / в HR — НИКОГА не се праща към публичния браузър!
  const DEFAULT_MASTERHUB_STORES = [
    { id: "01", name: "Lab01-Мол София", short_name: "Мол София", city: "София", address: "бул. Ал. Стамболийски 101", status: "active", hr: "hr_sofia_west" },
    { id: "02", name: "Lab02-Дъ Мол", short_name: "The Mall", city: "София", address: "бул. Цариградско шосе 115з", status: "active", hr: "hr_sofia_east" },
    { id: "03", name: "Lab03-Ринг Мол", short_name: "Ринг Мол", city: "София", address: "Околовръстен път 214", status: "active", hr: "hr_sofia_east" },
    { id: "04", name: "Lab04-Пловдив 1", short_name: "Център Пловдив", city: "Пловдив", address: "Център, Пловдив", status: "active", hr: "hr_plovdiv" },
    { id: "05", name: "Lab05-Графа", short_name: "Графа", city: "София", address: "ул. Граф Игнатиев", status: "active", hr: "hr_sofia_west" },
    { id: "06", name: "Lab06-Мол България", short_name: "Мол България", city: "София", address: "бул. България 69", status: "active", hr: "hr_sofia_west" },
    { id: "07", name: "Lab07-Мол Пловдив", short_name: "Мол Пловдив", city: "Пловдив", address: "ул. Перущица 8", status: "active", hr: "hr_plovdiv" },
    { id: "08", name: "Lab08-Пловдив Плаза Мол", short_name: "Пловдив Плаза Мол", city: "Пловдив", address: "Пловдив Плаза", status: "active", hr: "hr_plovdiv" },
    { id: "09", name: "Lab09-Делта Планет Варна", short_name: "Делта Планет Мол", city: "Варна", address: "бул. Сливница 185", status: "active", hr: "hr_sea" },
    { id: "10", name: "Lab10-Гранд Мол Варна", short_name: "Гранд Мол Варна", city: "Варна", address: "ул. Акад. А. Сахаров 2", status: "active", hr: "hr_sea" },
    { id: "11", name: "Lab11-Парадайс", short_name: "Парадайс Център", city: "София", address: "бул. Черни връх 100", status: "active", hr: "hr_sofia_east" },
    { id: "12", name: "Lab12-Бизнес Парк", short_name: "Бизнес Парк", city: "София", address: "ж.к. Младост 4", status: "active", hr: "hr_sofia_east" },
    { id: "13", name: "Lab13-Парк Център", short_name: "Парк Център", city: "София", address: "бул. Арсеналски 2", status: "active", hr: "hr_sofia_west" },
    { id: "14", name: "Lab14-Кауфланд Бъкстон", short_name: "Кауфланд Бъкстон", city: "София", address: "ул. Тодор Каблешков 3", status: "active", hr: "hr_sofia_west" },
    { id: "15", name: "Lab15-Кауфланд Люлин 3", short_name: "Кауфланд Люлин 3", city: "София", address: "бул. Царица Йоанна 97", status: "active", hr: "hr_sofia_west" },
    { id: "16", name: "Lab16-Студентски Град", short_name: "Студентски град", city: "София", address: "Студентски град", status: "active", hr: "hr_sofia_east" },
    { id: "17", name: "Lab17-Централни Хали", short_name: "Централни хали", city: "София", address: "бул. Мария Луиза 25", status: "active", hr: "hr_sofia_west" },
    { id: "18", name: "Lab18-Уест Мол", short_name: "Уест Мол", city: "София", address: "бул. Царица Йоанна 15", status: "active", hr: "hr_sofia_west" },
    { id: "19", name: "Lab19-Мол Галерия Бургас", short_name: "Мол Галерия Бургас", city: "Бургас", address: "ул. Янко Комитов 6", status: "active", hr: "hr_sea" },
    { id: "20", name: "Lab20-Еко Царацово", short_name: "Еко Царацово", city: "Пловдив", address: "Еко Царацово", status: "active", hr: "hr_plovdiv" },
    { id: "21", name: "Lab21-Кауфланд Изгрев", short_name: "Кауфланд Изгрев", city: "София", address: "ул. Д-р Любен Русев 2", status: "active", hr: "hr_sofia_east" },
    { id: "22", name: "Lab22-Галерия Стара Загора", short_name: "Мол Галерия", city: "Стара Загора", address: "бул. Патриарх Евтимий 30", status: "active", hr: "hr_plovdiv" },
    { id: "23", name: "Lab23-Витошка", short_name: "Витошка", city: "София", address: "бул. Витоша 14", status: "active", hr: "hr_sofia_west" },
    { id: "24", name: "Lab24-Холидей Парк", short_name: "Холидей Парк", city: "София", address: "бул. Никола Мушанов 149", status: "active", hr: "hr_sofia_west" },
    { id: "25", name: "Lab25-Хаджи Димитър", short_name: "Хаджи Димитър", city: "София", address: "ж.к. Хаджи Димитър", status: "active", hr: "hr_sofia_east" },
    { id: "26", name: "Lab26-Овча купел", short_name: "Овча купел", city: "София", address: "ул. Любляна 46", status: "active", hr: "hr_sofia_west" }
  ];

  function normalizePhoneDigits(raw) {
    let d = String(raw || "").replace(/\D/g, "");
    if (d.startsWith("00359")) d = "0" + d.slice(5);
    else if (d.startsWith("359") && d.length >= 11) d = "0" + d.slice(3);
    return d;
  }

  function loadMasterHubStores() {
    try {
      const saved = JSON.parse(localStorage.getItem(MASTERHUB_STORES_KEY) || "null");
      if (Array.isArray(saved) && saved.length) return saved;
    } catch (_) {}
    return DEFAULT_MASTERHUB_STORES.map(s => Object.assign({}, s));
  }

  function saveMasterHubStores(stores) {
    try {
      localStorage.setItem(MASTERHUB_STORES_KEY, JSON.stringify(stores));
    } catch (_) {}
  }

  // Добавяне на нов обект (симулира отваряне на нов обект в MasterHub -> oer_stores)
  function addSimulatedMasterHubStore({ code, shortName, city, address, status, hrUsername }) {
    const stores = loadMasterHubStores();
    const num = String(code || "").replace(/\D/g, "").padStart(2, "0") || String(stores.length + 1).padStart(2, "0");
    const cleanShort = String(shortName || "").trim();
    const cleanCity = String(city || "").trim();
    if (!cleanShort || !cleanCity) throw new Error("Въведи име на обекта и град.");
    const fullName = "Lab" + num + "-" + cleanShort;
    const item = {
      id: num,
      name: fullName,
      short_name: cleanShort,
      city: cleanCity,
      address: String(address || cleanCity).trim(),
      status: status === "opening" ? "opening" : "active",
      hr: String(hrUsername || "").trim()
    };
    const existsIdx = stores.findIndex(s => s.id === num || s.name === fullName);
    if (existsIdx !== -1) stores[existsIdx] = item;
    else stores.push(item);
    saveMasterHubStores(stores);
    return item;
  }

  function resetSimulatedStores() {
    localStorage.removeItem(MASTERHUB_STORES_KEY);
  }

  // За момента публичната QR форма се ползва само за София (смени на [] за всички градове)
  const PUBLIC_ALLOWED_CITIES = ["София"];

  // Изчистен ПУБЛИЧЕН списък за кандидата — без hr, без supervisor, без служебни имейли/телефони!
  function getPublicCitiesFromMasterHub() {
    const allowedNorm = PUBLIC_ALLOWED_CITIES.map(c => String(c || "").trim().toLowerCase()).filter(Boolean);
    const stores = loadMasterHubStores().filter(s => {
      if (s.status !== "active" && s.status !== "opening") return false;
      if (!allowedNorm.length) return true;
      return allowedNorm.includes(String(s.city || "").trim().toLowerCase());
    });
    const byCity = new Map();
    stores.forEach(s => {
      const city = (s.city || "София").trim();
      if (!byCity.has(city)) byCity.set(city, []);
      byCity.get(city).push({
        id: s.name,
        storeCode: s.id,
        label: s.short_name || s.name,
        addr: s.address || "",
        status: s.status
      });
    });
    const order = ["София", "Пловдив", "Варна", "Бургас", "Стара Загора"];
    return Array.from(byCity.entries())
      .sort((a, b) => {
        const ia = order.indexOf(a[0]);
        const ib = order.indexOf(b[0]);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return a[0].localeCompare(b[0], "bg");
      })
      .map(([name, list]) => ({ name, stores: list }));
  }

  // Намира отговорния HR профил за даден обект (съвместимо с getStoresForUser в stores_api.php)
  function resolveHrForStore(store, hrProfiles) {
    const raw = String(store && store.hr || "").trim().toLowerCase();
    if (raw && raw !== "човешки ресурси") {
      const exact = hrProfiles.find(u =>
        u.role === "hr" && (
          u.username.toLowerCase() === raw ||
          u.fullName.toLowerCase().includes(raw) ||
          raw.includes(u.fullName.toLowerCase())
        )
      );
      if (exact) return exact.username;
    }
    // Fail-safe по град (точно като в stores_api.php:395-409)
    const city = String(store && store.city || "").trim().toLowerCase();
    if (city) {
      const byCity = hrProfiles.find(u =>
        u.role === "hr" && Array.isArray(u.cities) && u.cities.some(c => c.toLowerCase() === city)
      );
      if (byCity) return byCity.username;
    }
    return null;
  }

  // Разпределение на нова QR кандидатура към правилните HR профили
  function routeApplication(payload, storesArg, hrProfilesArg) {
    const stores = storesArg || loadMasterHubStores();
    const hrProfiles = hrProfilesArg || DEMO_HR_PROFILES;
    const city = String(payload.city || "").trim();
    const selectedIds = Array.isArray(payload.preferredSites) ? payload.preferredSites : [];
    const anyStore = Boolean(payload.anyStoreInCity) || selectedIds.length === 0;

    const matchedStores = anyStore
      ? stores.filter(s => (s.status === "active" || s.status === "opening") && String(s.city || "").toLowerCase() === city.toLowerCase())
      : stores.filter(s => selectedIds.includes(s.name));

    const hrSet = new Set();
    matchedStores.forEach(s => {
      const hr = resolveHrForStore(s, hrProfiles);
      if (hr) hrSet.add(hr);
    });

    const visibleToHrs = Array.from(hrSet);

    if (visibleToHrs.length === 0) {
      return {
        mode: "unassigned_admin",
        primaryHr: "admin",
        visibleToHrs: ["admin"],
        claimedBy: null,
        needsClaim: false,
        reason: "Няма назначен HR за този нов обект/град — насочено автоматично към Админ, за да не се изгуби."
      };
    }

    if (visibleToHrs.length === 1) {
      const onlyHr = visibleToHrs[0];
      return {
        mode: anyStore ? "city_single_hr" : "direct_store_hr",
        primaryHr: onlyHr,
        visibleToHrs: [onlyHr],
        claimedBy: onlyHr,
        needsClaim: false,
        reason: anyStore
          ? ("Единствен HR за град " + city + " — насочено директно.")
          : ("Директно към отговорния HR за избрания обект.")
      };
    }

    return {
      mode: anyStore ? "city_shared_pool" : "multi_store_shared",
      primaryHr: visibleToHrs[0],
      visibleToHrs,
      claimedBy: null,
      needsClaim: true,
      reason: anyStore
        ? ("Град " + city + " се обслужва от " + visibleToHrs.length + " HR профила — вижда се при всички с бутон „Поеми“, за да не звънят двама души.")
        : ("Избраните обекти попадат при " + visibleToHrs.length + " различни HR профила — вижда се при тях с бутон „Поеми“.")
    };
  }

  // Автоматична проверка за дубликат / бивш служител / отхвърлен преди (САМО вътрешно в HR!)
  function checkDuplicateAndPrior(payload, existingInbox) {
    const normPhone = normalizePhoneDigits(payload.phone);
    const warnings = [];
    if (!normPhone) return warnings;

    // 1. Проверка в архив / служители / предишни интервюта
    DEMO_PRIOR_RECORDS.forEach(rec => {
      if (normalizePhoneDigits(rec.phone) === normPhone) {
        if (rec.kind === "rejected") {
          warnings.push({ level: "danger", label: "Отбелязан „Неподходящ“ преди", detail: rec.site + " (" + rec.date + "): " + rec.reason });
        } else if (rec.kind === "active_staff") {
          warnings.push({ level: "info", label: "Настоящ служител", detail: rec.reason });
        } else {
          warnings.push({ level: "warn", label: "Бивш служител", detail: rec.site + " (" + rec.date + "): " + rec.reason });
        }
      }
    });

    // 2. Проверка за повторно кандидатстване в последните 14 дни
    const now = Date.now();
    const inbox = existingInbox || loadInbox();
    const recent = inbox.find(item => {
      const p = normalizePhoneDigits(item.payload && item.payload.phone);
      const ts = new Date(item.payload && item.payload.createdAt || 0).getTime();
      return p === normPhone && (now - ts) < 14 * 86400000;
    });
    if (recent) {
      warnings.push({
        level: "warn",
        label: "Дублирана кандидатура (<14 дни)",
        detail: "Вече е пуснал заявка " + recent.ref + " (" + (recent.payload.site || "") + ")."
      });
    }

    return warnings;
  }

  // Проверка за anti-spam лимит по телефон (макс 1 активна заявка на 24 ч. от същия телефон в реалния сървър)
  function loadInbox() {
    try {
      const arr = JSON.parse(localStorage.getItem(HR_INBOX_KEY) || "[]");
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveInbox(list) {
    try {
      localStorage.setItem(HR_INBOX_KEY, JSON.stringify(list.slice(0, 50)));
    } catch (_) {}
  }

  function loadMovedCandidates() {
    try {
      const arr = JSON.parse(localStorage.getItem(HR_CANDIDATES_KEY) || "[]");
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveMovedCandidates(list) {
    try {
      localStorage.setItem(HR_CANDIDATES_KEY, JSON.stringify(list.slice(0, 50)));
    } catch (_) {}
  }

  function submitToInbox(payload, refCode) {
    const inbox = loadInbox();
    const routing = routeApplication(payload);
    const warnings = checkDuplicateAndPrior(payload, inbox);
    const entry = {
      id: "qr_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6),
      ref: refCode,
      inboxStatus: "new", // "new" | "moved" | "rejected"
      rejectReason: "",
      routing,
      warnings,
      payload,
      createdAtMs: Date.now()
    };
    inbox.unshift(entry);
    saveInbox(inbox);
    return entry;
  }

  function isVisibleToProfile(entry, profileUsername) {
    const prof = DEMO_HR_PROFILES.find(u => u.username === profileUsername);
    if (!prof || prof.role === "admin") return true;
    const r = entry.routing || {};
    if (r.claimedBy === profileUsername) return true;
    if (Array.isArray(r.visibleToHrs) && r.visibleToHrs.includes(profileUsername)) return true;
    return false;
  }

  function claimEntry(entryId, hrUsername) {
    const inbox = loadInbox();
    const it = inbox.find(x => x.id === entryId);
    if (!it) return null;
    it.routing.claimedBy = hrUsername;
    it.routing.needsClaim = false;
    if (!it.routing.visibleToHrs.includes(hrUsername)) it.routing.visibleToHrs.push(hrUsername);
    saveInbox(inbox);
    return it;
  }

  function reassignEntry(entryId, targetHrUsername) {
    const inbox = loadInbox();
    const it = inbox.find(x => x.id === entryId);
    if (!it) return null;
    it.routing.primaryHr = targetHrUsername;
    it.routing.claimedBy = targetHrUsername;
    it.routing.visibleToHrs = [targetHrUsername];
    it.routing.needsClaim = false;
    it.routing.mode = "manual_reassign";
    saveInbox(inbox);
    return it;
  }

  // Прехвърляне с 1 клик във формата на `candidates` в hr.php ("Хора за интервю")
  function moveEntryToHrCandidates(entryId, byUsername) {
    const inbox = loadInbox();
    const it = inbox.find(x => x.id === entryId);
    if (!it) return null;
    it.inboxStatus = "moved";
    if (!it.routing.claimedBy && byUsername && byUsername !== "admin") {
      it.routing.claimedBy = byUsername;
      it.routing.needsClaim = false;
    }
    saveInbox(inbox);

    const p = it.payload;
    const hrCand = {
      id: "cand_" + it.id,
      name: p.name,
      age: p.age,
      site: p.site,
      phone: p.phone,
      email: p.email || "",
      date: "",
      time: "",
      status: "За интервю",
      source: p.source,
      notes: p.notes,
      qrRef: it.ref,
      qrApplication: p.qrApplication,
      assignedHr: it.routing.claimedBy || it.routing.primaryHr,
      createdAt: Date.now(),
      createdBy: byUsername || "qr_bridge"
    };
    const cands = loadMovedCandidates();
    if (!cands.some(c => c.qrRef === it.ref)) {
      cands.unshift(hrCand);
      saveMovedCandidates(cands);
    }
    return hrCand;
  }

  function rejectEntry(entryId, reason, byUsername) {
    const inbox = loadInbox();
    const it = inbox.find(x => x.id === entryId);
    if (!it) return null;
    it.inboxStatus = "rejected";
    it.rejectReason = String(reason || "Неподходящ / отхвърлен от HR").trim();
    if (!it.routing.claimedBy && byUsername) it.routing.claimedBy = byUsername;
    saveInbox(inbox);
    return it;
  }

  function clearAllDemoData() {
    localStorage.removeItem(HR_INBOX_KEY);
    localStorage.removeItem(HR_CANDIDATES_KEY);
  }

  function getHrDisplayName(username) {
    const u = DEMO_HR_PROFILES.find(x => x.username === username);
    return u ? u.fullName : (username || "Неразпределен");
  }

  window.PL_ROUTING = {
    HR_PROFILES: DEMO_HR_PROFILES,
    PRIOR_RECORDS: DEMO_PRIOR_RECORDS,
    normalizePhoneDigits,
    loadMasterHubStores,
    addSimulatedMasterHubStore,
    resetSimulatedStores,
    getPublicCitiesFromMasterHub,
    resolveHrForStore,
    routeApplication,
    checkDuplicateAndPrior,
    loadInbox,
    loadMovedCandidates,
    submitToInbox,
    isVisibleToProfile,
    claimEntry,
    reassignEntry,
    moveEntryToHrCandidates,
    rejectEntry,
    clearAllDemoData,
    getHrDisplayName
  };
})();
