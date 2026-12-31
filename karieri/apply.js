(function () {
  "use strict";

  const API_BASE = "apply_api.php";
  const COMPANY = "„Фили Вайб“ АД";
  const MAX_FILE_BYTES = 5 * 1024 * 1024;
  const MAX_RAW_PHOTO_BYTES = 20 * 1024 * 1024;
  const PHOTO_MAX_DIM = 1200;
  const PHOTO_JPEG_QUALITY = 0.82;
  const DRAFT_KEY = "pl_karieri_draft_v1";
  const STORES_CACHE_KEY = "pl_karieri_stores_v1";
  const STORES_CACHE_TTL_MS = 15 * 60 * 1000;

  // Ключови думи по квартали и метростанции за умна търсачка в София
  const SOFIA_KEYWORDS = {
    "01": "зона б5 б-5 опълченска център руски паметник мол софия",
    "02": "младост 1 дружба полигона цариградско the mall дъ мол арена",
    "03": "симеоново драгалевци малинова долина икеа околовръстен ринг мол",
    "05": "център попа графа граф игнатиев ндк славейков",
    "06": "бъкстон манастирски ливади борово мотописта българия мол",
    "11": "лозенец хладилника витоша метро витоша черни връх парадайс",
    "12": "младост 4 младост метро бизнес парк камбаните",
    "13": "лозенец европейски съюз хемус ндк сити център парк център",
    "14": "бъкстон борово красно село каблешков манастирски ливади",
    "15": "люлин люлин 3 западен парк метро люлин царица йоанна",
    "16": "студентски град унсс ту нса дървеница витоша",
    "17": "център сердика метро сердика хали мария луиза лъвов мост",
    "18": "люлин метро люлин западен парк мега мол уест мол",
    "21": "изгрев изток дианабад гм димитров метро ж.к. изгрев",
    "23": "център витошка ндк сердика солунска бул витоша",
    "24": "красна поляна овча купел западен парк мушанов холидей парк",
    "25": "хаджи димитър подуяне сухата река метро хаджи димитър",
    "26": "овча купел нбу горна баня любов любляна метро мизия"
  };

  // За момента формата се ползва само за обектите в София (при разширяване идват динамично от apply_api.php)
  const FALLBACK_CITIES = [
    {
      name: "София",
      stores: [
        { id: "Lab01-Мол София", storeCode: "01", label: "Мол София", addr: "бул. Ал. Стамболийски 101", status: "active" },
        { id: "Lab02-Дъ Мол", storeCode: "02", label: "The Mall", addr: "бул. Цариградско шосе 115з", status: "active" },
        { id: "Lab03-Ринг Мол", storeCode: "03", label: "Ринг Мол", addr: "Околовръстен път 214", status: "active" },
        { id: "Lab05-Графа", storeCode: "05", label: "Графа", addr: "ул. Граф Игнатиев", status: "active" },
        { id: "Lab06-Мол България", storeCode: "06", label: "Мол България", addr: "бул. България 69", status: "active" },
        { id: "Lab11-Парадайс", storeCode: "11", label: "Парадайс Център", addr: "бул. Черни връх 100", status: "active" },
        { id: "Lab12-Бизнес Парк", storeCode: "12", label: "Бизнес Парк", addr: "ж.к. Младост 4", status: "active" },
        { id: "Lab13-Парк Център", storeCode: "13", label: "Парк Център", addr: "бул. Арсеналски 2", status: "active" },
        { id: "Lab14-Кауфланд Бъкстон", storeCode: "14", label: "Кауфланд Бъкстон", addr: "ул. Тодор Каблешков 3", status: "active" },
        { id: "Lab15-Кауфланд Люлин 3", storeCode: "15", label: "Кауфланд Люлин 3", addr: "бул. Царица Йоанна 97", status: "active" },
        { id: "Lab16-Студентски Град", storeCode: "16", label: "Студентски град", addr: "Студентски град", status: "active" },
        { id: "Lab17-Централни Хали", storeCode: "17", label: "Централни хали", addr: "бул. Мария Луиза 25", status: "active" },
        { id: "Lab18-Уест Мол", storeCode: "18", label: "Уест Мол", addr: "бул. Царица Йоанна 15", status: "active" },
        { id: "Lab21-Кауфланд Изгрев", storeCode: "21", label: "Кауфланд Изгрев", addr: "ул. Д-р Любен Русев 2", status: "active" },
        { id: "Lab23-Витошка", storeCode: "23", label: "Витошка", addr: "бул. Витоша 14", status: "active" },
        { id: "Lab24-Холидей Парк", storeCode: "24", label: "Холидей Парк", addr: "бул. Никола Мушанов 149", status: "active" },
        { id: "Lab25-Хаджи Димитър", storeCode: "25", label: "Хаджи Димитър", addr: "ж.к. Хаджи Димитър", status: "active" },
        { id: "Lab26-Овча купел", storeCode: "26", label: "Овча купел", addr: "ул. Любляна 46", status: "active" }
      ]
    }
  ];

  const ICONS = {
    meal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L2 19h20L12 2z"/><circle cx="12" cy="14" r="1.2" fill="currentColor"/><circle cx="9.5" cy="11" r="1" fill="currentColor"/><circle cx="14.5" cy="11.5" r="1" fill="currentColor"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    learn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>',
    trend: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>',
    file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/><path d="M9 13h6"/><path d="M9 17h4"/></svg>',
    phone: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1V20a1 1 0 01-1 1C10.61 21 3 13.39 3 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.46.57 3.58a1 1 0 01-.25 1.01l-2.2 2.2z"/></svg>',
    mail: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
    stepUser: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M5 20c1.5-3.5 4.2-5 7-5s5.5 1.5 7 5"/></svg>',
    stepPin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6-5.4-6-10a6 6 0 1112 0c0 4.6-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/></svg>',
    stepBag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="7" width="16" height="13" rx="2"/><path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2"/><path d="M4 12h16"/></svg>',
    stepSend: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>',
    stepCheck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>'
  };

  const OPTIONS = {
    perks: [
      { icon: "meal", label: "Безплатна консумация" },
      { icon: "clock", label: "График 4 / 6 / 8 ч." },
      { icon: "learn", label: "Платено обучение" },
      { icon: "trend", label: "Бонуси и развитие" }
    ],
    steps: [
      { n: 1, lbl: "За теб", icon: "stepUser" },
      { n: 2, lbl: "Обект", icon: "stepPin" },
      { n: 3, lbl: "Опит и CV", icon: "stepBag" },
      { n: 4, lbl: "Изпрати", icon: "stepSend" }
    ],
    positions: [
      { id: "insider", label: "Инсайдър (пицар / каса)", sub: "Приготвяне на пици, обслужване и работа в екип" },
      { id: "manager", label: "Отговорник / Управител", sub: "За кандидати с опит в управление на екип или смяна" }
    ],
    workloads: [
      { id: "8h", label: "8 часа", sub: "Пълен работен ден" },
      { id: "6h", label: "6 часа", sub: "Непълно работно време" },
      { id: "4h", label: "4 часа", sub: "Идеално за учене" },
      { id: "weekend", label: "Уикенди", sub: "Петък–Неделя" },
      { id: "flex", label: "Гъвкаво", sub: "По договорка" }
    ],
    shifts: [
      { id: "morning", label: "Сутрешни", sub: "Първа смяна" },
      { id: "evening", label: "Вечерни", sub: "Втора смяна" },
      { id: "rotate", label: "Редуване", sub: "Сутрин и вечер" },
      { id: "any", label: "Без значение", sub: "Както е удобно" }
    ],
    startOptions: [
      { id: "now", label: "Веднага" },
      { id: "week", label: "До 1 седмица" },
      { id: "month", label: "До 1 месец" },
      { id: "date", label: "Конкретна дата" }
    ],
    experiences: [
      { id: "none", label: "Без опит", sub: "Искам да се науча — има платено обучение" },
      { id: "service", label: "Обслужване / Каса", sub: "Търговия, кафе, ресторант или работа с клиенти" },
      { id: "kitchen", label: "Кухня / Пицария", sub: "Опит с храна, заготовка или пици" },
      { id: "lead", label: "Ръководен опит", sub: "Отговорник смяна, супервайзър или управител" }
    ],
    hearAbout: [
      { id: "poster_store", label: "Плакат в обект" },
      { id: "instagram_tiktok", label: "Instagram / TikTok" },
      { id: "facebook", label: "Facebook" },
      { id: "friend", label: "Приятел / колега" },
      { id: "flyer_ad", label: "Флаер / реклама" }
    ]
  };

  const state = {
    step: 1, // 1..4
    cities: FALLBACK_CITIES.map(c => ({ name: c.name, stores: c.stores.slice() })),
    liveBackend: false,
    storeSearch: "",
    errors: {},
    submitting: false,
    submitError: "",
    submittedRef: "",
    duplicateMessage: "",
    openedAt: Date.now(),
    honeypot: "",
    photoFile: null,
    photoMetaNote: "",
    photoPreviewUrl: "",
    cvFile: null,
    cvMetaNote: "",
    trackingCode: "",
    pendingStoreCode: "",
    restoredDraft: false,
    form: null
  };

  function createEmptyForm() {
    return {
      name: "",
      phone: "",
      age: "",
      email: "",
      city: state.cities.length ? state.cities[0].name : "София",
      anyStore: true,
      stores: [],
      position: "insider",
      workload: "8h",
      shift: "any",
      startWhen: "now",
      startDate: "",
      experience: "none",
      experienceNote: "",
      referral: "",
      source: "poster_store",
      gdpr: false
    };
  }

  state.form = createEmptyForm();

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatPhone(raw) {
    const clean = String(raw || "").replace(/[^\d+]/g, "");
    if (clean.startsWith("+359")) {
      const rest = clean.slice(4).slice(0, 9);
      return "+359 " + rest.replace(/(\d{3})(\d{3})(\d{0,3})/, (_, a, b, c) => [a, b, c].filter(Boolean).join(" "));
    }
    const digits = clean.replace(/\D/g, "").slice(0, 10);
    if (digits.length <= 4) return digits;
    if (digits.length <= 7) return digits.slice(0, 4) + " " + digits.slice(4);
    return digits.slice(0, 4) + " " + digits.slice(4, 7) + " " + digits.slice(7);
  }

  function isValidPhone(val) {
    const digits = String(val || "").replace(/\D/g, "");
    return digits.length >= 9 && digits.length <= 13;
  }

  function formatBytes(n) {
    if (!n) return "";
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return Math.round(n / 1024) + " KB";
    return (n / (1024 * 1024)).toFixed(1) + " MB";
  }

  function getCityObj(name) {
    return state.cities.find(c => c.name === name) || state.cities[0] || { name: "София", stores: [] };
  }

  function findLabel(list, id) {
    const hit = list.find(x => x.id === id);
    return hit ? hit.label : "—";
  }

  function saveDraft() {
    try {
      if (state.submittedRef || state.duplicateMessage) return;
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({
        step: state.step,
        form: state.form,
        trackingCode: state.trackingCode,
        savedAt: Date.now()
      }));
    } catch (_) {}
  }

  function clearDraft() {
    state.restoredDraft = false;
    try { sessionStorage.removeItem(DRAFT_KEY); } catch (_) {}
  }

  function restoreDraft() {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.form || (Date.now() - (parsed.savedAt || 0)) > 4 * 3600 * 1000) {
        sessionStorage.removeItem(DRAFT_KEY);
        return false;
      }
      const f = parsed.form;
      const hasData = Boolean((f.name && f.name.trim()) || (f.phone && f.phone.trim()) || Number(parsed.step) > 1);
      if (!hasData) return false;
      state.form = Object.assign(createEmptyForm(), f);
      state.step = Math.min(4, Math.max(1, Number(parsed.step) || 1));
      if (parsed.trackingCode) state.trackingCode = String(parsed.trackingCode);
      state.restoredDraft = true;
      return true;
    } catch (_) {
      return false;
    }
  }

  function applyPendingStore() {
    if (!state.pendingStoreCode) return;
    const code = String(state.pendingStoreCode).padStart(2, "0");
    for (let i = 0; i < state.cities.length; i++) {
      const hit = state.cities[i].stores.find(s =>
        String(s.storeCode || "").padStart(2, "0") === code ||
        String(s.id || "").toLowerCase().startsWith("lab" + code)
      );
      if (hit) {
        state.form.city = state.cities[i].name;
        state.form.anyStore = false;
        if (!state.form.stores.includes(hit.id)) state.form.stores = [hit.id];
        return;
      }
    }
  }

  function applyUrlParams() {
    try {
      const params = new URLSearchParams(window.location.search || "");
      const rawS = (params.get("s") || params.get("src") || params.get("utm_source") || "").trim().toLowerCase();
      const rawStore = (params.get("store") || params.get("lab") || "").trim().toLowerCase();
      if (rawS) {
        state.trackingCode = rawS.replace(/[^a-z0-9_-]/g, "").slice(0, 40);
        if (/^(ig|insta|instagram|tiktok|tt)$/.test(rawS)) state.form.source = "instagram_tiktok";
        else if (/^(fb|facebook|meta)$/.test(rawS)) state.form.source = "facebook";
        else if (/^(plakat|poster|qr|store)$/.test(rawS)) state.form.source = "poster_store";
        else if (/^(flaer|flyer|ad|ads)$/.test(rawS)) state.form.source = "flyer_ad";
        else if (/^(priqtel|friend|ref|kolega)$/.test(rawS)) state.form.source = "friend";
        const mLab = rawS.match(/^lab(\d{1,2})$/);
        if (mLab) {
          state.form.source = "poster_store";
          state.pendingStoreCode = mLab[1].padStart(2, "0");
        }
      }
      if (rawStore) {
        const mNum = rawStore.match(/(\d{1,2})/);
        if (mNum) state.pendingStoreCode = mNum[1].padStart(2, "0");
      }
      if (state.pendingStoreCode) applyPendingStore();
    } catch (_) {}
  }

  function matchesStoreQuery(store, query) {
    if (!query) return true;
    const code = String(store.storeCode || "").padStart(2, "0");
    const kw = SOFIA_KEYWORDS[code] || "";
    const hay = (
      String(store.label || "") + " " +
      String(store.addr || "") + " " +
      String(store.id || "") + " " +
      kw
    ).toLowerCase();
    return query.split(/\s+/).filter(Boolean).every(tok => hay.includes(tok));
  }

  function compressImageFile(file) {
    return new Promise((resolve) => {
      if (!file || !String(file.type || "").startsWith("image/")) {
        resolve({ file, note: formatBytes(file ? file.size : 0) });
        return;
      }
      const origSize = file.size;
      const objUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          const maxSide = Math.max(w, h);
          if (maxSide > PHOTO_MAX_DIM) {
            const ratio = PHOTO_MAX_DIM / maxSide;
            w = Math.max(1, Math.round(w * ratio));
            h = Math.max(1, Math.round(h * ratio));
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          canvas.toBlob((blob) => {
            URL.revokeObjectURL(objUrl);
            if (!blob || (blob.size >= origSize && origSize <= MAX_FILE_BYTES)) {
              resolve({ file, note: formatBytes(origSize) });
              return;
            }
            const baseName = String(file.name || "photo").replace(/\.[^.]+$/, "");
            const outFile = new File([blob], baseName + ".jpg", { type: "image/jpeg", lastModified: Date.now() });
            resolve({ file: outFile, note: formatBytes(outFile.size) + " (оптимизирана)" });
          }, "image/jpeg", PHOTO_JPEG_QUALITY);
        } catch (_) {
          URL.revokeObjectURL(objUrl);
          resolve({ file, note: formatBytes(origSize) });
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        resolve({ file, note: formatBytes(origSize) });
      };
      img.src = objUrl;
    });
  }

  function validateStep(stepNum) {
    const f = state.form;
    const errs = {};
    const checkAll = stepNum == null;

    if (checkAll || stepNum === 1) {
      if (f.name.trim().length < 3) errs.name = "Въведи име и фамилия.";
      if (!isValidPhone(f.phone)) errs.phone = "Въведи валиден телефон (напр. 0888 123 456).";
      const a = Number(f.age);
      if (!f.age || !Number.isFinite(a) || a < 14 || a > 80) errs.age = "14–80 г.";
    }
    if (checkAll || stepNum === 2) {
      if (!f.city) errs.city = "Избери град.";
      if (!f.anyStore && f.stores.length === 0) {
        errs.stores = "Избери поне един обект или отбележи „Няма значение“.";
      }
      if (f.startWhen === "date" && !f.startDate) {
        errs.startDate = "Избери ориентировъчна дата за старт.";
      }
    }
    if (checkAll || stepNum === 4) {
      if (!f.gdpr) {
        errs.gdpr = "Необходимо е съгласие за обработка на данните, за да изпратиш кандидатурата.";
      }
    }
    return errs;
  }

  function buildSummaryHtml() {
    const f = state.form;
    const cityObj = getCityObj(f.city);
    const loc = f.anyStore || !f.stores.length
      ? (f.city + " (всеки удобен обект)")
      : (f.city + " · " + f.stores.map(id => {
          const s = cityObj.stores.find(x => x.id === id);
          return s ? s.label : id;
        }).join(", "));
    const st = f.startWhen === "date" ? (f.startDate || "Конкретна дата") : findLabel(OPTIONS.startOptions, f.startWhen);
    const files = [
      state.photoFile ? "Снимка (" + state.photoFile.name + ")" : "",
      state.cvFile ? "CV (" + state.cvFile.name + ")" : ""
    ].filter(Boolean).join(" · ") || "Не са прикачени";

    const rows = [
      ["Кандидат", (f.name.trim() || "—") + (f.age ? ", " + f.age + " г." : "")],
      ["Телефон", f.phone.trim() || "—"],
      ["Позиция", findLabel(OPTIONS.positions, f.position)],
      ["Локация", loc],
      ["График", findLabel(OPTIONS.workloads, f.workload) + " · " + findLabel(OPTIONS.shifts, f.shift)],
      ["Старт", st],
      ["Опит", findLabel(OPTIONS.experiences, f.experience)],
      ["Файлове", files]
    ];
    return '<div class="summary-list">' + rows.map(([k, v]) =>
      '<div class="summary-row"><span class="summary-k">' + esc(k) + '</span><span class="summary-v">' + esc(v) + '</span></div>'
    ).join("") + '</div>';
  }

  function renderHeader(isDone) {
    return '' +
      '<header class="pl-header">' +
        '<div class="pl-header-inner">' +
          '<img src="assets/logo-dark.png" alt="PizzaLab" class="pl-header-logo" />' +
          '<div class="pl-header-right">' +
            '<span class="pl-hiring-pill"><span class="pl-live-dot" aria-hidden="true"></span><span>Кариери</span></span>' +
            '<span class="pl-step-badge">' + (isDone ? 'ГОТОВО ✓' : (state.step + ' / 4')) + '</span>' +
          '</div>' +
        '</div>' +
      '</header>';
  }

  function renderFooter() {
    return '' +
      '<footer class="pl-footer-clean">' +
        '<div class="pl-footer-inner">' +
          '<div class="pl-footer-contacts">' +
            '<a class="pl-footer-pill" href="tel:070042888">' + ICONS.phone + '<span>0700 42 888</span></a>' +
            '<a class="pl-footer-pill" href="mailto:help@pizzalab.bg">' + ICONS.mail + '<span>help@pizzalab.bg</span></a>' +
          '</div>' +
          '<div class="pl-footer-legal">PizzaLab · ' + esc(COMPANY) + ' · Защита на личните данни</div>' +
        '</div>' +
      '</footer>';
  }

  function renderBrandHero() {
    const totalStores = state.cities.reduce((sum, c) => sum + c.stores.length, 0);
    const locBadge = state.cities.length === 1
      ? (totalStores + ' обекта в ' + state.cities[0].name + ' · под 2 мин.')
      : (totalStores + ' обекта в ' + state.cities.length + ' града · под 2 мин.');
    return '' +
      '<section class="pl-brand-hero">' +
        '<div class="pl-hero-eyebrow"><span class="pl-eyebrow-mark" aria-hidden="true"></span><span>' + esc(locBadge) + '</span></div>' +
        '<h1 class="pl-hero-title">Стани част от екипа на <span>PizzaLab</span></h1>' +
        '<p class="pl-hero-sub">Без нужен опит — попълни формата в 4 бързи стъпки от телефона и ще ти се обадим до 24–48 часа.</p>' +
        '<!-- PHOTO_SLOT: готов слот за нови реални снимки на екипа по-късно -->' +
        '<div class="pl-photo-slot" id="plPhotoSlot"></div>' +
        '<div class="pl-perks-grid">' +
          OPTIONS.perks.map(p =>
            '<div class="pl-perk-chip">' +
              '<span class="pl-perk-icon" aria-hidden="true">' + ICONS[p.icon] + '</span>' +
              '<span class="pl-perk-txt">' + esc(p.label) + '</span>' +
            '</div>'
          ).join("") +
        '</div>' +
      '</section>';
  }

  function renderStepper() {
    const step = state.step;
    return '' +
      '<nav class="pl-stepper" aria-label="Стъпки на кандидатстване">' +
        OPTIONS.steps.map((it, idx) => {
          const isDone = it.n < step;
          const isActive = it.n === step;
          const cls = isDone ? " is-done" : (isActive ? " is-active" : "");
          const iconHtml = isDone ? ICONS.stepCheck : ICONS[it.icon];
          return '' +
            '<button type="button" class="pl-step-node' + cls + '"' +
              (isDone ? ' data-go="' + it.n + '"' : ' disabled') +
              (isActive ? ' aria-current="step"' : '') + '>' +
              '<span class="pl-step-circle">' + iconHtml + '</span>' +
              '<span class="pl-step-lbl">' + esc(it.lbl) + '</span>' +
            '</button>' +
            (idx < OPTIONS.steps.length - 1
              ? '<span class="pl-step-line' + (isDone ? ' is-done' : '') + '" aria-hidden="true"></span>'
              : '');
        }).join("") +
      '</nav>';
  }

  function renderStepCard() {
    const f = state.form;
    const e = state.errors;
    const ageNum = Number(f.age);
    const isMinor = f.age && Number.isFinite(ageNum) && ageNum >= 14 && ageNum < 18;
    const errBanner = state.submitError
      ? '<div class="api-error-banner" role="alert">' + esc(state.submitError) + '</div>'
      : '';

    /* --- СТЪПКА 1: ЗА ТЕБ --- */
    if (state.step === 1) {
      return '' +
        '<div class="form-card">' +
          '<div class="section-head">' +
            '<div class="section-kicker">Стъпка 1 от 4</div>' +
            '<h2 class="section-title">Попълнете данните</h2>' +
            '<p class="section-sub">Остави актуален контакт, за да ти звъннем за кратко интервю.</p>' +
          '</div>' +
          '<div class="field-stack">' +
            '<input type="text" class="hp-field" name="website" tabindex="-1" autocomplete="off" data-hp="1" value="' + esc(state.honeypot) + '" aria-hidden="true" />' +
            '<div class="field">' +
              '<label class="field-label" for="inpName"><span>Име и фамилия<span class="req-star">*</span></span></label>' +
              '<input id="inpName" data-bind="name" type="text" class="input" autocomplete="name" placeholder="напр. Мария Георгиева" value="' + esc(f.name) + '" />' +
              (e.name ? '<div class="field-err">' + esc(e.name) + '</div>' : '') +
            '</div>' +
            '<div class="field-row-2">' +
              '<div class="field">' +
                '<label class="field-label" for="inpPhone"><span>Телефон<span class="req-star">*</span></span></label>' +
                '<input id="inpPhone" data-bind="phone" type="tel" inputmode="tel" class="input" autocomplete="tel" placeholder="0888 123 456" value="' + esc(f.phone) + '" />' +
                (e.phone ? '<div class="field-err">' + esc(e.phone) + '</div>' : '') +
              '</div>' +
              '<div class="field">' +
                '<label class="field-label" for="inpAge"><span>Възраст<span class="req-star">*</span></span></label>' +
                '<input id="inpAge" data-bind="age" type="number" inputmode="numeric" min="14" max="80" class="input" placeholder="21" value="' + esc(f.age) + '" />' +
                (e.age ? '<div class="field-err">' + esc(e.age) + '</div>' : '') +
              '</div>' +
            '</div>' +
            '<div id="minorNoticeSlot">' +
              (isMinor ? '<div class="minor-banner"><strong>За кандидати под 18 г.:</strong> Приемаме ученици на 4/6 ч. с писмено съгласие от родител и без смени след 22:00 ч.</div>' : '') +
            '</div>' +
            '<div class="field">' +
              '<label class="field-label" for="inpEmail"><span>Имейл</span><span class="field-opt">по избор</span></label>' +
              '<input id="inpEmail" data-bind="email" type="email" autocomplete="email" class="input" placeholder="maria@example.com" value="' + esc(f.email) + '" />' +
            '</div>' +
          '</div>' +
          '<div class="action-bar">' +
            '<button type="button" class="btn-primary" data-next="2">Продължи към обект →</button>' +
          '</div>' +
        '</div>';
    }

    /* --- СТЪПКА 2: ОБЕКТ И ГРАФИК --- */
    if (state.step === 2) {
      const cityObj = getCityObj(f.city);
      if (f.city !== cityObj.name) f.city = cityObj.name;
      const singleCity = state.cities.length === 1;
      const q = state.storeSearch.trim().toLowerCase();
      const filteredStores = cityObj.stores.filter(s => matchesStoreQuery(s, q));

      return '' +
        '<div class="form-card">' +
          '<div class="section-head">' +
            '<div class="section-kicker">Стъпка 2 от 4</div>' +
            '<h2 class="section-title">' + (singleCity ? ('Обект в ' + esc(f.city) + ' и смени') : 'Град, обект и смени') + '</h2>' +
            '<p class="section-sub">Избери удобен обект, позиция и какъв график търсиш.</p>' +
          '</div>' +
          '<div class="field-stack">' +
            (!singleCity
              ? '<div class="field">' +
                  '<span class="field-label"><span>Град<span class="req-star">*</span></span></span>' +
                  '<div class="chip-grid">' +
                    state.cities.map(c =>
                      '<button type="button" class="chip' + (f.city === c.name ? ' is-selected' : '') + '" data-city="' + esc(c.name) + '">' +
                        esc(c.name) + ' (' + c.stores.length + ')' +
                      '</button>'
                    ).join("") +
                  '</div>' +
                '</div>'
              : '') +
            '<div class="field">' +
              '<span class="field-label"><span>Предпочитан обект в ' + esc(f.city) + '</span><span class="field-opt">може и повече от 1</span></span>' +
              '<div class="store-box">' +
                '<button type="button" class="store-item' + (f.anyStore ? ' is-selected' : '') + '" data-any-store="1">' +
                  '<div><div class="store-item-name">Няма значение — най-удобният свободен обект</div><div class="store-item-addr">Екипът ще ти предложи най-близкия до теб в ' + esc(f.city) + '</div></div>' +
                  '<span class="store-check" aria-hidden="true">' + (f.anyStore ? '✓' : '') + '</span>' +
                '</button>' +
                (cityObj.stores.length > 5
                  ? '<input type="search" id="inpStoreSearch" class="input" style="padding:10px 13px;font-size:13.5px;" placeholder="Търси обект или квартал (напр. Младост)…" value="' + esc(state.storeSearch) + '" />'
                  : '') +
                '<div class="store-list">' +
                  filteredStores.map(s => {
                    const sel = !f.anyStore && f.stores.includes(s.id);
                    const tag = s.status === "opening" ? '<span class="store-opening-tag">Скоро отваря</span>' : '';
                    return '<button type="button" class="store-item' + (sel ? ' is-selected' : '') + '" data-store="' + esc(s.id) + '">' +
                      '<div><div class="store-item-name">' + esc(s.label) + tag + '</div><div class="store-item-addr">' + esc(s.addr || "") + '</div></div>' +
                      '<span class="store-check" aria-hidden="true">' + (sel ? '✓' : '') + '</span>' +
                    '</button>';
                  }).join("") +
                  (!filteredStores.length ? '<div class="field-opt" style="padding:8px 4px;">Няма намерен обект за „' + esc(state.storeSearch) + '“.</div>' : '') +
                '</div>' +
              '</div>' +
              (e.stores ? '<div class="field-err">' + esc(e.stores) + '</div>' : '') +
            '</div>' +
          '</div>' +
          '<div class="section-divider"></div>' +
          '<div class="field-stack">' +
            '<div class="field">' +
              '<span class="field-label"><span>За коя позиция кандидатстваш?</span></span>' +
              '<div class="choice-grid is-single-col">' +
                OPTIONS.positions.map(p =>
                  '<button type="button" class="choice-card' + (f.position === p.id ? ' is-selected' : '') + '" data-pick="position" data-val="' + esc(p.id) + '">' +
                    '<div class="choice-card-top"><span class="choice-card-title">' + esc(p.label) + '</span><span class="choice-check" aria-hidden="true">✓</span></div>' +
                    '<span class="choice-card-sub">' + esc(p.sub) + '</span>' +
                  '</button>'
                ).join("") +
              '</div>' +
            '</div>' +
            '<div class="field">' +
              '<span class="field-label"><span>Желан договор / заетост<span class="req-star">*</span></span></span>' +
              '<div class="choice-grid">' +
                OPTIONS.workloads.map(w =>
                  '<button type="button" class="choice-card' + (f.workload === w.id ? ' is-selected' : '') + '" data-pick="workload" data-val="' + esc(w.id) + '">' +
                    '<div class="choice-card-top"><span class="choice-card-title">' + esc(w.label) + '</span><span class="choice-check" aria-hidden="true">✓</span></div>' +
                    '<span class="choice-card-sub">' + esc(w.sub) + '</span>' +
                  '</button>'
                ).join("") +
              '</div>' +
            '</div>' +
            '<div class="field">' +
              '<span class="field-label"><span>Предпочитана смяна<span class="req-star">*</span></span></span>' +
              '<div class="choice-grid">' +
                OPTIONS.shifts.map(s =>
                  '<button type="button" class="choice-card' + (f.shift === s.id ? ' is-selected' : '') + '" data-pick="shift" data-val="' + esc(s.id) + '">' +
                    '<div class="choice-card-top"><span class="choice-card-title">' + esc(s.label) + '</span><span class="choice-check" aria-hidden="true">✓</span></div>' +
                    '<span class="choice-card-sub">' + esc(s.sub) + '</span>' +
                  '</button>'
                ).join("") +
              '</div>' +
            '</div>' +
            '<div class="field">' +
              '<span class="field-label"><span>Кога можеш да започнеш?<span class="req-star">*</span></span></span>' +
              '<div class="chip-grid">' +
                OPTIONS.startOptions.map(o =>
                  '<button type="button" class="chip' + (f.startWhen === o.id ? ' is-selected' : '') + '" data-pick="startWhen" data-val="' + esc(o.id) + '">' +
                    esc(o.label) +
                  '</button>'
                ).join("") +
              '</div>' +
              (f.startWhen === "date"
                ? '<div style="margin-top:6px;"><input type="date" id="inpStartDate" data-bind="startDate" class="input" value="' + esc(f.startDate) + '" /></div>'
                : '') +
              (e.startDate ? '<div class="field-err">' + esc(e.startDate) + '</div>' : '') +
            '</div>' +
          '</div>' +
          '<div class="action-bar">' +
            '<button type="button" class="btn-secondary" data-go="1">← Назад</button>' +
            '<button type="button" class="btn-primary" data-next="3">Опит и CV →</button>' +
          '</div>' +
        '</div>';
    }

    /* --- СТЪПКА 3: ОПИТ, СНИМКА И CV --- */
    if (state.step === 3) {
      return '' +
        '<div class="form-card">' +
          '<div class="section-head">' +
            '<div class="section-kicker">Стъпка 3 от 4</div>' +
            '<h2 class="section-title">Опит, снимка и CV</h2>' +
            '<p class="section-sub">Не е нужен предишен опит — фирменото обучение се заплаща.</p>' +
          '</div>' +
          errBanner +
          '<div class="field-stack">' +
            '<div class="field">' +
              '<span class="field-label"><span>Предишен опит</span></span>' +
              '<div class="choice-grid is-single-col">' +
                OPTIONS.experiences.map(ex =>
                  '<button type="button" class="choice-card' + (f.experience === ex.id ? ' is-selected' : '') + '" data-pick="experience" data-val="' + esc(ex.id) + '">' +
                    '<div class="choice-card-top"><span class="choice-card-title">' + esc(ex.label) + '</span><span class="choice-check" aria-hidden="true">✓</span></div>' +
                    '<span class="choice-card-sub">' + esc(ex.sub) + '</span>' +
                  '</button>'
                ).join("") +
              '</div>' +
            '</div>' +
            '<div class="field">' +
              '<span class="field-label"><span>Снимка и/или CV</span><span class="field-opt">по избор · авто-оптимизация</span></span>' +
              '<div class="upload-grid">' +
                '<div class="upload-zone">' +
                  (state.photoFile
                    ? '<img class="upload-preview-thumb" src="' + esc(state.photoPreviewUrl) + '" alt="Снимка" />' +
                      '<div class="upload-file-badge">' + esc(state.photoFile.name) + '</div>' +
                      '<div class="upload-sub">' + esc(state.photoMetaNote || formatBytes(state.photoFile.size)) + '</div>' +
                      '<button type="button" class="upload-remove" data-clear-file="photo">Премахни</button>'
                    : '<input type="file" accept="image/jpeg,image/png,image/webp" id="inpPhoto" data-file="photo" aria-label="Качи снимка" />' +
                      '<span class="upload-icon" aria-hidden="true">' + ICONS.camera + '</span>' +
                      '<div class="upload-title">Качи снимка</div>' +
                      '<div class="upload-sub">Селфи или портрет (JPG / PNG)</div>') +
                '</div>' +
                '<div class="upload-zone">' +
                  (state.cvFile
                    ? '<span class="upload-icon" aria-hidden="true">' + ICONS.file + '</span>' +
                      '<div class="upload-file-badge">' + esc(state.cvFile.name) + '</div>' +
                      '<div class="upload-sub">' + esc(state.cvMetaNote || formatBytes(state.cvFile.size)) + '</div>' +
                      '<button type="button" class="upload-remove" data-clear-file="cv">Премахни</button>'
                    : '<input type="file" accept=".pdf,.doc,.docx,image/jpeg,image/png,image/webp" id="inpCv" data-file="cv" aria-label="Качи CV" />' +
                      '<span class="upload-icon" aria-hidden="true">' + ICONS.file + '</span>' +
                      '<div class="upload-title">Качи CV</div>' +
                      '<div class="upload-sub">PDF, Word или снимка</div>') +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="field">' +
              '<label class="field-label" for="inpExpNote"><span>Разкажи ни накратко за теб</span><span class="field-opt">по избор</span></label>' +
              '<textarea id="inpExpNote" data-bind="experienceNote" class="textarea" maxlength="1000" placeholder="Напр. уча редовно, свободен съм следобед и уикендите…">' + esc(f.experienceNote) + '</textarea>' +
            '</div>' +
            '<div class="field">' +
              '<label class="field-label" for="inpReferral"><span>Имаш ли приятел в PizzaLab?</span><span class="field-opt">по избор</span></label>' +
              '<input id="inpReferral" data-bind="referral" type="text" class="input" maxlength="120" placeholder="Име на колегата, който те препоръча" value="' + esc(f.referral) + '" />' +
            '</div>' +
          '</div>' +
          '<div class="action-bar">' +
            '<button type="button" class="btn-secondary" data-go="2">← Назад</button>' +
            '<button type="button" class="btn-primary" data-next="4">Към преглед →</button>' +
          '</div>' +
        '</div>';
    }

    /* --- СТЪПКА 4: ПРЕГЛЕД И ИЗПРАЩАНЕ --- */
    return '' +
      '<div class="form-card">' +
        '<div class="section-head">' +
          '<div class="section-kicker">Стъпка 4 от 4</div>' +
          '<h2 class="section-title">Провери и изпрати</h2>' +
          '<p class="section-sub">Готово е — можеш да цъкнеш предишна стъпка горе за редакция.</p>' +
        '</div>' +
        errBanner +
        buildSummaryHtml() +
        '<div style="height:14px;"></div>' +
        '<div class="field-stack">' +
          '<div class="field">' +
            '<span class="field-label"><span>Откъде разбра за нас?</span><span class="field-opt">помага на екипа ни</span></span>' +
            '<div class="chip-grid">' +
              OPTIONS.hearAbout.map(h =>
                '<button type="button" class="chip' + (f.source === h.id ? ' is-selected' : '') + '" data-pick="source" data-val="' + esc(h.id) + '">' +
                  esc(h.label) +
                '</button>'
              ).join("") +
            '</div>' +
          '</div>' +
          '<label class="consent-box">' +
            '<input type="checkbox" id="inpGdpr" data-check="gdpr"' + (f.gdpr ? ' checked' : '') + ' />' +
            '<span>Съгласен(а) съм ' + esc(COMPANY) + ' (PizzaLab) да обработва предоставените от мен данни за целите на подбора и да се свърже с мен по телефон, Viber или имейл.</span>' +
          '</label>' +
          (e.gdpr ? '<div class="field-err">' + esc(e.gdpr) + '</div>' : '') +
        '</div>' +
        '<div class="action-bar">' +
          '<button type="button" class="btn-secondary" data-go="3"' + (state.submitting ? ' disabled' : '') + '>← Назад</button>' +
          '<button type="button" class="btn-primary" data-action="submit"' + (state.submitting ? ' disabled' : '') + '>' +
            (state.submitting ? 'Изпращане…' : 'Изпрати кандидатура') +
          '</button>' +
        '</div>' +
      '</div>';
  }

  function renderSuccessCard() {
    const title = state.duplicateMessage ? "Вече имаме твоята заявка" : "Кандидатурата е изпратена!";
    const subtitle = state.duplicateMessage
      ? esc(state.duplicateMessage)
      : ('Благодарим ти, <strong>' + esc(state.form.name.trim()) + '</strong>! Екипът Човешки ресурси на PizzaLab ще прегледа кандидатурата ти и ще ти се обади до 24–48 часа.');

    return '' +
      '<div class="success-card">' +
        '<div class="success-ring" aria-hidden="true">✓</div>' +
        '<h1 class="success-title">' + title + '</h1>' +
        '<p class="success-sub">' + subtitle + '</p>' +
        (state.submittedRef ? '<div class="success-ref">Номер на заявка: ' + esc(state.submittedRef) + '</div>' : '') +
        buildSummaryHtml() +
        '<div class="action-bar" style="margin-top:18px;">' +
          '<button type="button" class="btn-secondary" style="width:100%;" data-action="reset">Изпрати нова кандидатура</button>' +
        '</div>' +
      '</div>';
  }

  function render() {
    const root = document.getElementById("plApplyRoot");
    if (!root) return;

    const isDone = Boolean(state.submittedRef || state.duplicateMessage);
    const draftBar = (!isDone && state.restoredDraft)
      ? '<div class="draft-banner"><span>Продължаваш от запазената си чернова.</span><button type="button" class="draft-reset-btn" data-action="reset">Започни отначало</button></div>'
      : '';
    const bodyHtml = isDone
      ? renderSuccessCard()
      : ((state.step === 1 ? renderBrandHero() : '') + renderStepper() + draftBar + renderStepCard());

    root.innerHTML = '' +
      renderHeader(isDone) +
      '<main class="pl-main">' + bodyHtml + '</main>' +
      renderFooter();

    bindEvents(root);
  }

  function bindEvents(root) {
    root.querySelectorAll("[data-hp]").forEach(el => {
      el.addEventListener("input", () => { state.honeypot = el.value; });
    });

    root.querySelectorAll("[data-bind]").forEach(el => {
      el.addEventListener("input", () => {
        const key = el.getAttribute("data-bind");
        let val = el.value;
        if (key === "phone") {
          val = formatPhone(val);
          if (el.value !== val) el.value = val;
        }
        state.form[key] = val;
        saveDraft();
        if (state.errors[key]) delete state.errors[key];
        if (key === "age") {
          const slot = document.getElementById("minorNoticeSlot");
          if (slot) {
            const a = Number(val);
            slot.innerHTML = (val && Number.isFinite(a) && a >= 14 && a < 18)
              ? '<div class="minor-banner"><strong>За кандидати под 18 г.:</strong> Приемаме ученици на 4/6 ч. с писмено съгласие от родител и без смени след 22:00 ч.</div>'
              : '';
          }
        }
      });
    });

    root.querySelectorAll("[data-check]").forEach(el => {
      el.addEventListener("change", () => {
        const key = el.getAttribute("data-check");
        state.form[key] = el.checked;
        saveDraft();
        if (el.checked && state.errors[key]) {
          delete state.errors[key];
          render();
        }
      });
    });

    root.querySelectorAll("[data-pick]").forEach(btn => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-pick");
        const val = btn.getAttribute("data-val");
        state.form[key] = val;
        if (key === "startWhen" && val !== "date") delete state.errors.startDate;
        saveDraft();
        render();
      });
    });

    root.querySelectorAll("[data-city]").forEach(btn => {
      btn.addEventListener("click", () => {
        const city = btn.getAttribute("data-city");
        if (state.form.city !== city) {
          state.form.city = city;
          state.form.stores = [];
          state.form.anyStore = true;
          state.storeSearch = "";
          delete state.errors.stores;
        }
        saveDraft();
        render();
      });
    });

    root.querySelectorAll("[data-any-store]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.form.anyStore = true;
        state.form.stores = [];
        delete state.errors.stores;
        saveDraft();
        render();
      });
    });

    root.querySelectorAll("[data-store]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-store");
        state.form.anyStore = false;
        const idx = state.form.stores.indexOf(id);
        if (idx === -1) state.form.stores.push(id);
        else state.form.stores.splice(idx, 1);
        if (state.form.stores.length === 0) state.form.anyStore = true;
        delete state.errors.stores;
        saveDraft();
        render();
      });
    });

    const searchEl = root.querySelector("#inpStoreSearch");
    if (searchEl) {
      searchEl.addEventListener("input", () => {
        state.storeSearch = searchEl.value;
        const pos = searchEl.selectionStart || searchEl.value.length;
        render();
        const nextEl = document.getElementById("inpStoreSearch");
        if (nextEl) {
          nextEl.focus();
          nextEl.setSelectionRange(pos, pos);
        }
      });
    }

    root.querySelectorAll("[data-file]").forEach(input => {
      input.addEventListener("change", async () => {
        const kind = input.getAttribute("data-file");
        const rawFile = input.files && input.files[0];
        if (!rawFile) return;

        const isImage = String(rawFile.type || "").startsWith("image/");
        if (isImage && rawFile.size > MAX_RAW_PHOTO_BYTES) {
          state.submitError = "Снимката „" + rawFile.name + "“ е твърде голяма (над 20 MB).";
          input.value = "";
          render();
          return;
        }
        if (!isImage && rawFile.size > MAX_FILE_BYTES) {
          state.submitError = "Файлът „" + rawFile.name + "“ надвишава лимита от 5 MB.";
          input.value = "";
          render();
          return;
        }

        const processed = isImage ? await compressImageFile(rawFile) : { file: rawFile, note: formatBytes(rawFile.size) };
        if (processed.file.size > MAX_FILE_BYTES) {
          state.submitError = "Файлът „" + rawFile.name + "“ остава над 5 MB дори след оптимизация.";
          input.value = "";
          render();
          return;
        }

        state.submitError = "";
        if (kind === "photo") {
          if (state.photoPreviewUrl) URL.revokeObjectURL(state.photoPreviewUrl);
          state.photoFile = processed.file;
          state.photoMetaNote = processed.note;
          state.photoPreviewUrl = URL.createObjectURL(processed.file);
        } else {
          state.cvFile = processed.file;
          state.cvMetaNote = processed.note;
        }
        render();
      });
    });

    root.querySelectorAll("[data-clear-file]").forEach(btn => {
      btn.addEventListener("click", () => {
        const kind = btn.getAttribute("data-clear-file");
        if (kind === "photo") {
          if (state.photoPreviewUrl) URL.revokeObjectURL(state.photoPreviewUrl);
          state.photoFile = null;
          state.photoMetaNote = "";
          state.photoPreviewUrl = "";
        } else {
          state.cvFile = null;
          state.cvMetaNote = "";
        }
        render();
      });
    });

    root.querySelectorAll("[data-next]").forEach(btn => {
      btn.addEventListener("click", () => {
        const target = Number(btn.getAttribute("data-next"));
        const errs = validateStep(state.step);
        state.errors = errs;
        state.submitError = "";
        if (Object.keys(errs).length) {
          render();
          const first = document.querySelector(".field-err");
          if (first) first.scrollIntoView({ behavior: "smooth", block: "center" });
          return;
        }
        state.step = target;
        state.restoredDraft = false;
        saveDraft();
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    root.querySelectorAll("[data-go]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.errors = {};
        state.submitError = "";
        state.step = Number(btn.getAttribute("data-go"));
        state.restoredDraft = false;
        saveDraft();
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    root.querySelectorAll('[data-action="submit"]').forEach(btn => {
      btn.addEventListener("click", handleSubmit);
    });

    root.querySelectorAll('[data-action="reset"]').forEach(btn => {
      btn.addEventListener("click", () => {
        if (state.photoPreviewUrl) URL.revokeObjectURL(state.photoPreviewUrl);
        state.photoFile = null;
        state.photoMetaNote = "";
        state.photoPreviewUrl = "";
        state.cvFile = null;
        state.cvMetaNote = "";
        state.form = createEmptyForm();
        state.step = 1;
        state.errors = {};
        state.submitError = "";
        state.submittedRef = "";
        state.duplicateMessage = "";
        state.honeypot = "";
        state.openedAt = Date.now();
        clearDraft();
        applyUrlParams();
        render();
        window.scrollTo(0, 0);
      });
    });
  }

  async function handleSubmit() {
    if (state.submitting) return;
    if (state.honeypot.trim() !== "") {
      state.submittedRef = "PL-" + Math.floor(1000 + Math.random() * 9000);
      clearDraft();
      render();
      window.scrollTo(0, 0);
      return;
    }

    const errs = validateStep(null);
    state.errors = errs;
    if (Object.keys(errs).length) {
      if (errs.name || errs.phone || errs.age) state.step = 1;
      else if (errs.city || errs.stores || errs.startDate) state.step = 2;
      else state.step = 4;
      render();
      const first = document.querySelector(".field-err");
      if (first) first.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    if (!state.liveBackend) {
      state.submittedRef = "PL-" + Math.floor(1000 + Math.random() * 9000);
      clearDraft();
      render();
      window.scrollTo(0, 0);
      return;
    }

    state.submitting = true;
    state.submitError = "";
    render();

    const fd = new FormData();
    const f = state.form;
    fd.append("name", f.name.trim());
    fd.append("phone", f.phone.trim());
    fd.append("age", String(f.age));
    fd.append("email", f.email.trim());
    fd.append("city", f.city);
    fd.append("anyStore", f.anyStore ? "1" : "0");
    if (!f.anyStore) {
      f.stores.forEach(s => fd.append("stores[]", s));
    }
    fd.append("position", f.position);
    fd.append("workload", f.workload);
    fd.append("shift", f.shift);
    fd.append("startWhen", f.startWhen);
    fd.append("startDate", f.startWhen === "date" ? f.startDate : "");
    fd.append("experience", f.experience);
    fd.append("experienceNote", f.experienceNote.trim());
    fd.append("referral", f.referral.trim());
    fd.append("source", f.source);
    if (state.trackingCode) fd.append("trackingCode", state.trackingCode);
    fd.append("gdpr", f.gdpr ? "1" : "0");
    fd.append("website", state.honeypot);
    fd.append("elapsedMs", String(Math.max(0, Date.now() - state.openedAt)));
    if (state.photoFile) fd.append("photo", state.photoFile);
    if (state.cvFile) fd.append("cv", state.cvFile);

    try {
      const res = await fetch(API_BASE + "?action=apply", {
        method: "POST",
        body: fd,
        credentials: "same-origin"
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data && data.ok) {
        if (data.duplicateToday) {
          state.duplicateMessage = data.message || "Вече получихме кандидатурата ти днес — HR екипът ще се свърже с теб!";
        } else {
          state.submittedRef = String(data.ref || "PL-OK");
        }
        clearDraft();
        state.submitting = false;
        render();
        window.scrollTo(0, 0);
        return;
      }
      state.submitError = (data && data.error)
        ? String(data.error)
        : "Възникна временна грешка при изпращане. Опитай отново след минута.";
    } catch (_) {
      state.submitError = "Няма връзка със сървъра. Провери интернета си и опитай отново.";
    }

    state.submitting = false;
    render();
  }

  function hydrateCachedStores() {
    try {
      const raw = localStorage.getItem(STORES_CACHE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.cities) && parsed.cities.length && (Date.now() - (parsed.savedAt || 0)) < STORES_CACHE_TTL_MS) {
        state.cities = parsed.cities;
        if (!state.cities.some(c => c.name === state.form.city)) {
          state.form.city = state.cities[0].name;
        }
      }
    } catch (_) {}
  }

  async function loadLiveStores() {
    try {
      const res = await fetch(API_BASE + "?action=stores", {
        method: "GET",
        headers: { "Accept": "application/json" },
        credentials: "same-origin"
      });
      if (!res.ok) return;
      const text = await res.text();
      if (!text || text.trim().startsWith("<?php")) return;
      const data = JSON.parse(text);
      if (data && data.ok && Array.isArray(data.cities) && data.cities.length) {
        state.cities = data.cities;
        state.liveBackend = true;
        try {
          localStorage.setItem(STORES_CACHE_KEY, JSON.stringify({ cities: data.cities, savedAt: Date.now() }));
        } catch (_) {}
        if (!state.cities.some(c => c.name === state.form.city)) {
          state.form.city = state.cities[0].name;
          state.form.stores = [];
          state.form.anyStore = true;
        }
        applyPendingStore();
        render();
      }
    } catch (_) {
      // Статичен fallback за GitHub Pages преглед
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    hydrateCachedStores();
    restoreDraft();
    applyUrlParams();
    render();
    loadLiveStores();
  });
})();
