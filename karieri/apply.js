(function () {
  "use strict";

  const API_BASE = "apply_api.php";
  const COMPANY = "„Фили Вайб“ АД";
  const MAX_FILE_BYTES = 5 * 1024 * 1024;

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
    },
    {
      name: "Пловдив",
      stores: [
        { id: "Lab04-Пловдив 1", storeCode: "04", label: "Център Пловдив", addr: "Център, Пловдив", status: "active" },
        { id: "Lab07-Мол Пловдив", storeCode: "07", label: "Мол Пловдив", addr: "ул. Перущица 8", status: "active" },
        { id: "Lab08-Пловдив Плаза Мол", storeCode: "08", label: "Пловдив Плаза Мол", addr: "Пловдив Плаза", status: "active" },
        { id: "Lab20-Еко Царацово", storeCode: "20", label: "Еко Царацово", addr: "Еко Царацово", status: "active" }
      ]
    },
    {
      name: "Варна",
      stores: [
        { id: "Lab09-Делта Планет Варна", storeCode: "09", label: "Делта Планет Мол", addr: "бул. Сливница 185", status: "active" },
        { id: "Lab10-Гранд Мол Варна", storeCode: "10", label: "Гранд Мол Варна", addr: "ул. Акад. А. Сахаров 2", status: "active" }
      ]
    },
    {
      name: "Бургас",
      stores: [
        { id: "Lab19-Мол Галерия Бургас", storeCode: "19", label: "Мол Галерия Бургас", addr: "ул. Янко Комитов 6", status: "active" }
      ]
    },
    {
      name: "Стара Загора",
      stores: [
        { id: "Lab22-Галерия Стара Загора", storeCode: "22", label: "Мол Галерия", addr: "бул. Патриарх Евтимий 30", status: "active" }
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
    mail: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>'
  };

  const OPTIONS = {
    perks: [
      { icon: "meal", label: "Безплатна консумация" },
      { icon: "clock", label: "График 4 / 6 / 8 ч." },
      { icon: "learn", label: "Платено обучение" },
      { icon: "trend", label: "Бонуси и развитие" }
    ],
    layers: [
      { n: 1, name: "Тесто" },
      { n: 2, name: "Сос" },
      { n: 3, name: "Топинги" },
      { n: 4, name: "Изпечи" }
    ],
    positions: [
      { id: "insider", label: "Инсайдър (пицар / каса)", short: "Инсайдър", sub: "Приготвяне на пици, обслужване и работа в екип" },
      { id: "manager", label: "Отговорник / Управител", short: "Управител", sub: "За кандидати с опит в управление на екип или смяна" }
    ],
    workloads: [
      { id: "8h", label: "8 часа", short: "8 ч.", sub: "Пълен ден" },
      { id: "6h", label: "6 часа", short: "6 ч.", sub: "Непълно време" },
      { id: "4h", label: "4 часа", short: "4 ч.", sub: "За учащи" },
      { id: "weekend", label: "Уикенди", short: "Уикенд", sub: "Пет–Нед" },
      { id: "flex", label: "Гъвкаво", short: "Гъвкаво", sub: "По договорка" }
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
      { id: "none", label: "Без опит", sub: "Платено обучение от нулата" },
      { id: "service", label: "Обслужване / Каса", sub: "Кафе, търговия, клиенти" },
      { id: "kitchen", label: "Кухня / Пицария", sub: "Заготовка, храна или пици" },
      { id: "lead", label: "Ръководен опит", sub: "Отговорник или управител" }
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
    step: 1,            // 1: Тесто (Локация) | 2: Сос (График) | 3: Топинги (Позиция/Опит/CV) | 4: В пещта (Контакти/Изпрати)
    maxLayer: 1,        // 1..4 — колко слоя са сложени на пицата
    freshLayer: 1,      // кой слой току-що се отключи за spring анимация
    pulsePizza: false,  // тактилен pop при смяна на съставка
    showExtras: false,  // бележка + препоръка toggle на Стъпка 3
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
    photoPreviewUrl: "",
    cvFile: null,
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

  function findOpt(list, id) {
    return list.find(x => x.id === id) || list[0] || { label: "—", short: "—" };
  }

  function getLocationSummaryShort() {
    const f = state.form;
    const cityObj = getCityObj(f.city);
    if (f.anyStore || !f.stores.length) return f.city + " · Всеки обект";
    if (f.stores.length === 1) {
      const st = cityObj.stores.find(x => x.id === f.stores[0]);
      return f.city + " · " + (st ? st.label : f.stores[0]);
    }
    return f.city + " · " + f.stores.length + " обекта";
  }

  function getPersonSummaryShort() {
    const f = state.form;
    const nm = f.name.trim();
    if (!nm && !f.age) return "";
    return (nm || "Кандидат") + (f.age ? ", " + f.age + " г." : "");
  }

  function validateStep(stepNum) {
    const f = state.form;
    const errs = {};
    const checkAll = stepNum == null;

    if (checkAll || stepNum === 1) {
      if (!f.city) errs.city = "Избери град.";
      if (!f.anyStore && f.stores.length === 0) {
        errs.stores = "Избери поне един обект или отбележи „Няма значение“.";
      }
    }
    if (checkAll || stepNum === 2) {
      if (f.startWhen === "date" && !f.startDate) {
        errs.startDate = "Избери ориентировъчна дата за старт.";
      }
    }
    if (checkAll || stepNum === 4) {
      if (f.name.trim().length < 3) errs.name = "Въведи име и фамилия.";
      if (!isValidPhone(f.phone)) errs.phone = "Въведи валиден телефон (напр. 0888 123 456).";
      const a = Number(f.age);
      if (!f.age || !Number.isFinite(a) || a < 14 || a > 80) errs.age = "14–80 г.";
      if (!f.gdpr) {
        errs.gdpr = "Необходимо е съгласие за обработка на данните, за да изпратиш кандидатурата.";
      }
    }
    return errs;
  }

  /* ==========================================================================
     LIVE VECTOR SVG PIZZA (Layer 1: Dough · 2: Sauce · 3: Toppings · 4: Baked)
     ========================================================================== */
  function renderPizzaSvg(layerCount, isDone) {
    const f = state.form;
    const fresh = isDone ? 0 : state.freshLayer;
    const popCls = !isDone && state.pulsePizza ? " is-pop" : "";
    const isManager = f.position === "manager";
    const hasExtra = Boolean(state.photoFile || state.cvFile);

    const doughLayer = '' +
      '<g class="pz-layer' + (fresh === 1 ? ' is-fresh' : '') + '">' +
        '<circle cx="90" cy="90" r="72" fill="#E8A938" />' +
        '<circle cx="90" cy="90" r="65" fill="#F8CD62" />' +
        '<circle cx="90" cy="90" r="59" fill="#FCE7AE" />' +
        '<circle cx="48" cy="39" r="3.2" fill="#D99124" opacity="0.55" />' +
        '<circle cx="136" cy="46" r="2.6" fill="#D99124" opacity="0.5" />' +
        '<circle cx="147" cy="108" r="3.4" fill="#D99124" opacity="0.55" />' +
        '<circle cx="52" cy="141" r="2.8" fill="#D99124" opacity="0.5" />' +
        '<circle cx="29" cy="84" r="2.4" fill="#D99124" opacity="0.45" />' +
      '</g>';

    const sauceLayer = layerCount >= 2 ? ('' +
      '<g class="pz-layer' + (fresh === 2 ? ' is-fresh' : '') + '">' +
        '<circle cx="90" cy="90" r="55" fill="#CC1C22" />' +
        '<circle cx="90" cy="90" r="50" fill="#D9262C" />' +
        '<path d="M55 62 A42 42 0 0 1 114 52" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" opacity="0.22" />' +
        '<circle cx="72" cy="70" r="2" fill="#991B1B" opacity="0.45" />' +
        '<circle cx="110" cy="84" r="2.2" fill="#991B1B" opacity="0.45" />' +
        '<circle cx="84" cy="116" r="2" fill="#991B1B" opacity="0.45" />' +
      '</g>') : '';

    const toppingsLayer = layerCount >= 3 ? ('' +
      '<g class="pz-layer' + (fresh === 3 ? ' is-fresh' : '') + '">' +
        // Разтопена моцарела (органична вълнообразна форма)
        '<path d="M90 42 C108 42 121 49 129 61 C138 73 139 90 133 105 C127 121 113 134 96 137 C78 140 60 132 50 118 C40 103 40 83 48 67 C56 51 72 42 90 42 Z" fill="#FFF7D6" />' +
        '<circle cx="67" cy="65" r="14" fill="#FFFBEF" opacity="0.85" />' +
        '<circle cx="112" cy="70" r="13" fill="#FFFBEF" opacity="0.85" />' +
        '<circle cx="109" cy="111" r="14" fill="#FFFBEF" opacity="0.85" />' +
        '<circle cx="69" cy="109" r="12" fill="#FFFBEF" opacity="0.85" />' +
        // Пеперони
        '<circle cx="68" cy="66" r="9.5" fill="#CC1C22" />' +
        '<circle cx="65" cy="63" r="1.8" fill="#F8A3A6" />' +
        '<circle cx="114" cy="72" r="9.5" fill="#CC1C22" />' +
        '<circle cx="111" cy="69" r="1.8" fill="#F8A3A6" />' +
        '<circle cx="108" cy="114" r="9.5" fill="#CC1C22" />' +
        '<circle cx="105" cy="111" r="1.8" fill="#F8A3A6" />' +
        '<circle cx="65" cy="108" r="9.5" fill="#CC1C22" />' +
        '<circle cx="62" cy="105" r="1.8" fill="#F8A3A6" />' +
        '<circle cx="90" cy="90" r="9" fill="' + (isManager ? '#FBCB31' : '#CC1C22') + '" />' +
        (isManager
          ? '<path d="M90 83 L92.1 87.6 L97 88.2 L93.4 91.5 L94.3 96.4 L90 94 L85.7 96.4 L86.6 91.5 L83 88.2 L87.9 87.6 Z" fill="#141414" />'
          : '<circle cx="87.5" cy="87.5" r="1.7" fill="#F8A3A6" />') +
        // Свеж босилек
        '<path d="M92 52 C100 50 105 56 101 64 C94 65 89 59 92 52 Z" fill="#16A34A" />' +
        '<path d="M51 86 C56 80 64 82 64 90 C57 94 50 92 51 86 Z" fill="#16A34A" />' +
        '<path d="M123 94 C130 92 134 99 128 106 C121 106 118 99 123 94 Z" fill="#16A34A" />' +
        '<path d="M84 121 C91 118 97 123 93 131 C86 132 81 127 84 121 Z" fill="#16A34A" />' +
        // Златни акценти (царевица / екстра топинг)
        '<circle cx="82" cy="61" r="2.6" fill="#FBCB31" />' +
        '<circle cx="117" cy="92" r="2.6" fill="#FBCB31" />' +
        '<circle cx="77" cy="119" r="2.6" fill="#FBCB31" />' +
        (hasExtra ? '<circle cx="101" cy="79" r="3" fill="#16A34A" /><circle cx="79" cy="99" r="3" fill="#FBCB31" />' : '') +
      '</g>') : '';

    const ovenLayer = layerCount >= 4 ? ('' +
      '<g class="pz-layer' + (fresh === 4 ? ' is-fresh' : '') + '">' +
        // Фини линии на нарязаните 6 парчета
        '<g stroke="#78350F" stroke-width="1.2" opacity="0.22" stroke-linecap="round">' +
          '<line x1="90" y1="22" x2="90" y2="158" />' +
          '<line x1="31" y1="56" x2="149" y2="124" />' +
          '<line x1="149" y1="56" x2="31" y2="124" />' +
        '</g>' +
        // Топла пара от пещта
        '<path class="pz-steam" d="M68 18 C64 11 72 8 68 2" fill="none" stroke="#E5A92A" stroke-width="2.4" stroke-linecap="round" />' +
        '<path class="pz-steam pz-steam-2" d="M90 14 C86 7 94 4 90 -2" fill="none" stroke="#CC1C22" stroke-width="2.4" stroke-linecap="round" />' +
        '<path class="pz-steam pz-steam-3" d="M112 18 C108 11 116 8 112 2" fill="none" stroke="#E5A92A" stroke-width="2.4" stroke-linecap="round" />' +
      '</g>') : '';

    return '' +
      '<svg class="pizza-svg' + popCls + '" viewBox="0 0 180 180" role="img" aria-label="Сглобена PizzaLab рецепта — слой ' + layerCount + ' от 4">' +
        '<circle cx="90" cy="94" r="73" fill="rgba(20, 20, 20, 0.06)" />' +
        '<circle cx="90" cy="90" r="75" fill="none" stroke="#E5DEC9" stroke-width="1.5" stroke-dasharray="5 5" />' +
        doughLayer +
        sauceLayer +
        toppingsLayer +
        ovenLayer +
      '</svg>';
  }

  function renderPizzaBoard() {
    const f = state.form;
    const wl = findOpt(OPTIONS.workloads, f.workload);
    const sh = findOpt(OPTIONS.shifts, f.shift);
    const pos = findOpt(OPTIONS.positions, f.position);
    const exp = findOpt(OPTIONS.experiences, f.experience);
    const personTxt = getPersonSummaryShort();

    const pct = Math.min(100, Math.round((state.maxLayer / 4) * 100));

    const l1Val = getLocationSummaryShort();
    const l2Val = state.maxLayer >= 2 ? (wl.short + " · " + sh.label) : "";
    const l3Val = state.maxLayer >= 3 ? (pos.short + " · " + exp.label) : "";

    return '' +
      '<section class="pizza-stage" aria-label="Твоята PizzaLab рецепта">' +
        '<div class="pizza-stage-top">' +
          '<div class="pizza-plate-wrap">' +
            renderPizzaSvg(state.maxLayer, false) +
            '<span class="pizza-pct-pill">' + pct + '% готова</span>' +
          '</div>' +
          '<div class="recipe-ticket">' +
            '<div class="recipe-kicker"><span>Твоята рецепта</span><span>' + state.step + ' / 4</span></div>' +
            '<button type="button" class="recipe-line' + (state.step === 1 ? ' is-active' : '') + '" data-go="1">' +
              '<span class="recipe-dot is-l1"></span>' +
              '<span class="recipe-k">Тесто:</span>' +
              '<span class="recipe-v">' + esc(l1Val) + '</span>' +
            '</button>' +
            '<button type="button" class="recipe-line' + (state.step === 2 ? ' is-active' : '') + '" data-go="2">' +
              '<span class="recipe-dot' + (state.maxLayer >= 2 ? ' is-l2' : '') + '"></span>' +
              '<span class="recipe-k">Сос:</span>' +
              '<span class="recipe-v' + (l2Val ? '' : ' is-empty') + '">' + esc(l2Val || "Избери график…") + '</span>' +
            '</button>' +
            '<button type="button" class="recipe-line' + (state.step === 3 ? ' is-active' : '') + '" data-go="3">' +
              '<span class="recipe-dot' + (state.maxLayer >= 3 ? ' is-l3' : '') + '"></span>' +
              '<span class="recipe-k">Топинг:</span>' +
              '<span class="recipe-v' + (l3Val ? '' : ' is-empty') + '">' + esc(l3Val || "Избери позиция…") + '</span>' +
            '</button>' +
            '<button type="button" class="recipe-line' + (state.step === 4 ? ' is-active' : '') + '" data-go="4">' +
              '<span id="recipePersonDot" class="recipe-dot' + (personTxt ? ' is-l4' : '') + '"></span>' +
              '<span class="recipe-k">За:</span>' +
              '<span id="recipePersonVal" class="recipe-v' + (personTxt ? '' : ' is-empty') + '">' + esc(personTxt || "Твоето име…") + '</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="pizza-layers-nav" role="tablist" aria-label="Слоеве на кандидатурата">' +
          OPTIONS.layers.map(l => {
            const cls = l.n === state.step ? " is-active" : (l.n < state.step || l.n <= state.maxLayer ? " is-done" : "");
            const mark = (l.n < state.step || (l.n <= state.maxLayer && l.n !== state.step)) ? "✓" : (l.n + ".");
            return '<button type="button" class="layer-tab' + cls + '" data-go="' + l.n + '">' +
              '<span class="layer-tab-num">' + mark + '</span><span>' + esc(l.name) + '</span>' +
            '</button>';
          }).join("") +
        '</div>' +
      '</section>';
  }

  function renderHeader(isDone) {
    return '' +
      '<header class="pl-header">' +
        '<div class="pl-header-inner">' +
          '<img src="assets/logo-dark.png" alt="PizzaLab" class="pl-header-logo" />' +
          '<div class="pl-header-right">' +
            '<span class="pl-hiring-pill"><span class="pl-live-dot" aria-hidden="true"></span><span>Кариери</span></span>' +
            '<span class="pl-step-badge">' + (isDone ? 'ГОТОВО ✓' : ('СЛОЙ ' + state.step + ' / 4')) + '</span>' +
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

  function renderHeroAndSlot() {
    const totalStores = state.cities.reduce((sum, c) => sum + c.stores.length, 0);
    return '' +
      '<section class="pl-brand-hero">' +
        '<div class="pl-hero-eyebrow"><span class="pl-eyebrow-mark" aria-hidden="true"></span><span>' + totalStores + ' обекта в ' + state.cities.length + ' града · под 60 сек.</span></div>' +
        '<h1 class="pl-hero-title">Сглоби си работата <span>като пица</span></h1>' +
        '<p class="pl-hero-sub">Избери съставките си с няколко клика — без скучни анкети и без нужен опит.</p>' +
        '<!-- PHOTO_SLOT: готов слот за нови реални снимки на екипа по-късно -->' +
        '<div class="pl-photo-slot" id="plPhotoSlot"></div>' +
      '</section>';
  }

  function renderPerksGrid() {
    return '' +
      '<div class="pl-perks-grid">' +
        OPTIONS.perks.map(p =>
          '<div class="pl-perk-chip">' +
            '<span class="pl-perk-icon" aria-hidden="true">' + ICONS[p.icon] + '</span>' +
            '<span class="pl-perk-txt">' + esc(p.label) + '</span>' +
          '</div>'
        ).join("") +
      '</div>';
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
    const st = f.startWhen === "date" ? (f.startDate || "Конкретна дата") : findOpt(OPTIONS.startOptions, f.startWhen).label;
    const files = [
      state.photoFile ? "Снимка (" + state.photoFile.name + ")" : "",
      state.cvFile ? "CV (" + state.cvFile.name + ")" : ""
    ].filter(Boolean).join(" · ") || "Не са прикачени";

    const rows = [
      ["Кандидат", (f.name.trim() || "—") + (f.age ? ", " + f.age + " г." : "")],
      ["Телефон", f.phone.trim() || "—"],
      ["Локация", loc],
      ["График", findOpt(OPTIONS.workloads, f.workload).label + " · " + findOpt(OPTIONS.shifts, f.shift).label],
      ["Старт", st],
      ["Позиция", findOpt(OPTIONS.positions, f.position).label],
      ["Опит", findOpt(OPTIONS.experiences, f.experience).label],
      ["Файлове", files]
    ];
    return '<div class="summary-list">' + rows.map(([k, v]) =>
      '<div class="summary-row"><span class="summary-k">' + esc(k) + '</span><span class="summary-v">' + esc(v) + '</span></div>'
    ).join("") + '</div>';
  }

  function renderStepCard() {
    const f = state.form;
    const e = state.errors;
    const errBanner = state.submitError
      ? '<div class="api-error-banner" role="alert">' + esc(state.submitError) + '</div>'
      : '';

    /* --- СЛОЙ 1: ТЕСТОТО (Град и обект) --- */
    if (state.step === 1) {
      const cityObj = getCityObj(f.city);
      if (f.city !== cityObj.name) f.city = cityObj.name;
      const q = state.storeSearch.trim().toLowerCase();
      const filteredStores = cityObj.stores.filter(s =>
        !q || s.label.toLowerCase().includes(q) || (s.addr || "").toLowerCase().includes(q)
      );

      return '' +
        '<div class="builder-card">' +
          '<div class="layer-head"><span class="layer-badge">Слой 1 · Тестото</span></div>' +
          '<h2 class="layer-title">Къде да разточим тестото?</h2>' +
          '<p class="layer-hint">Избери град и удобен обект (или остави „Няма значение“).</p>' +
          '<div class="field-stack">' +
            '<div class="field">' +
              '<span class="field-label"><span>Град<span class="req-star">*</span></span></span>' +
              '<div class="chip-grid">' +
                state.cities.map(c =>
                  '<button type="button" class="chip' + (f.city === c.name ? ' is-selected' : '') + '" data-city="' + esc(c.name) + '">' +
                    esc(c.name) + ' (' + c.stores.length + ')' +
                  '</button>'
                ).join("") +
              '</div>' +
            '</div>' +
            '<div class="field">' +
              '<span class="field-label"><span>Обект в ' + esc(f.city) + '</span><span class="field-opt">може и повече от 1</span></span>' +
              '<div class="store-box">' +
                '<button type="button" class="store-item' + (f.anyStore ? ' is-selected' : '') + '" data-any-store="1">' +
                  '<div><div class="store-item-name">Няма значение — най-удобният обект</div><div class="store-item-addr">Екипът ще ти предложи най-близкия до теб в ' + esc(f.city) + '</div></div>' +
                  '<span class="store-check" aria-hidden="true">' + (f.anyStore ? '✓' : '') + '</span>' +
                '</button>' +
                (cityObj.stores.length > 5
                  ? '<input type="search" id="inpStoreSearch" class="input" style="padding:10px 13px;font-size:13.5px;" placeholder="Търси квартал или мол (напр. Парадайс)…" value="' + esc(state.storeSearch) + '" />'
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
          '<div class="action-bar">' +
            '<button type="button" class="btn-primary" data-next="2">Добави соса →</button>' +
          '</div>' +
        '</div>' +
        renderPerksGrid();
    }

    /* --- СЛОЙ 2: СОСЪТ (График, смени и старт) --- */
    if (state.step === 2) {
      return '' +
        '<div class="builder-card">' +
          '<div class="layer-head"><span class="layer-badge is-sauce">Слой 2 · Сосът</span></div>' +
          '<h2 class="layer-title">Какъв ритъм и смени ти пасват?</h2>' +
          '<p class="layer-hint">Съобразяваме графика с лекции, училище и свободно време.</p>' +
          '<div class="field-stack">' +
            '<div class="field">' +
              '<span class="field-label"><span>Заетост</span></span>' +
              '<div class="chip-grid">' +
                OPTIONS.workloads.map(w =>
                  '<button type="button" class="chip' + (f.workload === w.id ? ' is-selected' : '') + '" data-pick="workload" data-val="' + esc(w.id) + '">' +
                    esc(w.label) +
                  '</button>'
                ).join("") +
              '</div>' +
            '</div>' +
            '<div class="field">' +
              '<span class="field-label"><span>Предпочитана смяна</span></span>' +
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
              '<span class="field-label"><span>Кога можеш да започнеш?</span></span>' +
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
            '<button type="button" class="btn-secondary" data-go="1" aria-label="Назад">←</button>' +
            '<button type="button" class="btn-primary" data-next="3">Сложи топингите →</button>' +
          '</div>' +
        '</div>';
    }

    /* --- СЛОЙ 3: ТОПИНГИТЕ (Позиция, опит, по избор снимка/CV) --- */
    if (state.step === 3) {
      const extrasOpen = state.showExtras || Boolean(f.experienceNote.trim() || f.referral.trim());
      return '' +
        '<div class="builder-card">' +
          '<div class="layer-head"><span class="layer-badge is-toppings">Слой 3 · Топингите</span></div>' +
          '<h2 class="layer-title">Каква роля и опит добавяш?</h2>' +
          '<p class="layer-hint">Не е нужен опит — обучаваме те от нулата и обучението се заплаща.</p>' +
          errBanner +
          '<div class="field-stack">' +
            '<div class="field">' +
              '<span class="field-label"><span>Позиция</span></span>' +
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
              '<span class="field-label"><span>Предишен опит</span></span>' +
              '<div class="choice-grid">' +
                OPTIONS.experiences.map(ex =>
                  '<button type="button" class="choice-card' + (f.experience === ex.id ? ' is-selected' : '') + '" data-pick="experience" data-val="' + esc(ex.id) + '">' +
                    '<div class="choice-card-top"><span class="choice-card-title">' + esc(ex.label) + '</span><span class="choice-check" aria-hidden="true">✓</span></div>' +
                    '<span class="choice-card-sub">' + esc(ex.sub) + '</span>' +
                  '</button>'
                ).join("") +
              '</div>' +
            '</div>' +
            '<div class="field">' +
              '<span class="field-label"><span>Екстра топинги: снимка / CV</span><span class="field-opt">по избор, до 5 MB</span></span>' +
              '<div class="upload-grid">' +
                '<div class="upload-zone">' +
                  (state.photoFile
                    ? '<img class="upload-preview-thumb" src="' + esc(state.photoPreviewUrl) + '" alt="Снимка" />' +
                      '<div class="upload-file-badge">' + esc(state.photoFile.name) + '</div>' +
                      '<button type="button" class="upload-remove" data-clear-file="photo">Премахни</button>'
                    : '<input type="file" accept="image/jpeg,image/png,image/webp" id="inpPhoto" data-file="photo" aria-label="Качи снимка" />' +
                      '<span class="upload-icon" aria-hidden="true">' + ICONS.camera + '</span>' +
                      '<div class="upload-title">Снимка</div>' +
                      '<div class="upload-sub">Камера / галерия</div>') +
                '</div>' +
                '<div class="upload-zone">' +
                  (state.cvFile
                    ? '<span class="upload-icon" aria-hidden="true">' + ICONS.file + '</span>' +
                      '<div class="upload-file-badge">' + esc(state.cvFile.name) + '</div>' +
                      '<div class="upload-sub">' + esc(formatBytes(state.cvFile.size)) + '</div>' +
                      '<button type="button" class="upload-remove" data-clear-file="cv">Премахни</button>'
                    : '<input type="file" accept=".pdf,.doc,.docx,image/jpeg,image/png,image/webp" id="inpCv" data-file="cv" aria-label="Качи CV" />' +
                      '<span class="upload-icon" aria-hidden="true">' + ICONS.file + '</span>' +
                      '<div class="upload-title">CV файл</div>' +
                      '<div class="upload-sub">PDF / Word / снимка</div>') +
                '</div>' +
              '</div>' +
            '</div>' +
            (extrasOpen
              ? '<div class="field">' +
                  '<label class="field-label" for="inpExpNote"><span>Няколко думи за теб</span><span class="field-opt">по избор</span></label>' +
                  '<textarea id="inpExpNote" data-bind="experienceNote" class="textarea" maxlength="1000" placeholder="Къде си работил или какво търсиш?">' + esc(f.experienceNote) + '</textarea>' +
                '</div>' +
                '<div class="field">' +
                  '<label class="field-label" for="inpReferral"><span>Приятел в PizzaLab?</span><span class="field-opt">по избор</span></label>' +
                  '<input id="inpReferral" data-bind="referral" type="text" class="input" maxlength="120" placeholder="Име на колегата" value="' + esc(f.referral) + '" />' +
                '</div>'
              : '<button type="button" class="extras-toggle" data-toggle-extras="1"><span>+ Бележка или приятел в PizzaLab</span><span class="field-opt">по избор</span></button>') +
          '</div>' +
          '<div class="action-bar">' +
            '<button type="button" class="btn-secondary" data-go="2" aria-label="Назад">←</button>' +
            '<button type="button" class="btn-primary" data-next="4">Сложи в пещта →</button>' +
          '</div>' +
        '</div>';
    }

    /* --- СЛОЙ 4: В ПЕЩТА! (Твоите данни и изпращане) --- */
    const ageNum = Number(f.age);
    const isMinor = f.age && Number.isFinite(ageNum) && ageNum >= 14 && ageNum < 18;

    return '' +
      '<div class="builder-card">' +
        '<div class="layer-head"><span class="layer-badge is-oven">Слой 4 · В пещта!</span></div>' +
        '<h2 class="layer-title">Още 10 секунди и рецептата е готова!</h2>' +
        '<p class="layer-hint">Остави контакт, за да ти се обадим до 24–48 часа за кратко интервю.</p>' +
        errBanner +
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
          '<div class="field">' +
            '<span class="field-label"><span>Откъде разбра за нас?</span><span class="field-opt">1 клик</span></span>' +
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
          '<button type="button" class="btn-secondary" data-go="3" aria-label="Назад"' + (state.submitting ? ' disabled' : '') + '>←</button>' +
          '<button type="button" class="btn-primary" data-action="submit"' + (state.submitting ? ' disabled' : '') + '>' +
            (state.submitting ? 'Пече се…' : 'Изпечи и изпрати →') +
          '</button>' +
        '</div>' +
      '</div>';
  }

  function renderSuccessCard() {
    const title = state.duplicateMessage ? "Вече имаме твоята рецепта" : "Твоята PizzaLab рецепта е приета!";
    const subtitle = state.duplicateMessage
      ? esc(state.duplicateMessage)
      : ('Благодарим ти, <strong>' + esc(state.form.name.trim()) + '</strong>! Екипът ни получи кандидатурата ти и ще ти се обади до 24–48 часа.');

    return '' +
      '<div class="success-card">' +
        '<div class="success-pizza-badge">' +
          renderPizzaSvg(4, true) +
          '<span class="success-check-dot" aria-hidden="true">✓</span>' +
        '</div>' +
        '<h1 class="success-title">' + title + '</h1>' +
        '<p class="success-sub">' + subtitle + '</p>' +
        (state.submittedRef ? '<div class="success-ref">Поръчка #' + esc(state.submittedRef) + '</div>' : '') +
        buildSummaryHtml() +
        '<div class="action-bar" style="margin-top:18px;">' +
          '<button type="button" class="btn-secondary" style="width:100%;" data-action="reset">Сглоби нова кандидатура</button>' +
        '</div>' +
      '</div>';
  }

  function render() {
    const root = document.getElementById("plApplyRoot");
    if (!root) return;

    const isDone = Boolean(state.submittedRef || state.duplicateMessage);
    const bodyHtml = isDone
      ? renderSuccessCard()
      : ((state.step === 1 ? renderHeroAndSlot() : '') + renderPizzaBoard() + renderStepCard());

    root.innerHTML = '' +
      renderHeader(isDone) +
      '<main class="pl-main">' + bodyHtml + '</main>' +
      renderFooter();

    state.freshLayer = 0;
    state.pulsePizza = false;
    bindEvents(root);
  }

  function syncLivePersonRecipe() {
    const el = document.getElementById("recipePersonVal");
    const dot = document.getElementById("recipePersonDot");
    const txt = getPersonSummaryShort();
    if (el) {
      el.textContent = txt || "Твоето име…";
      el.className = "recipe-v" + (txt ? "" : " is-empty");
    }
    if (dot) {
      dot.className = "recipe-dot" + (txt ? " is-l4" : "");
    }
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
        if (state.errors[key]) delete state.errors[key];
        if (key === "name" || key === "age") syncLivePersonRecipe();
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
        state.pulsePizza = true;
        if (key === "startWhen" && val !== "date") delete state.errors.startDate;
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
        state.pulsePizza = true;
        render();
      });
    });

    root.querySelectorAll("[data-any-store]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.form.anyStore = true;
        state.form.stores = [];
        delete state.errors.stores;
        state.pulsePizza = true;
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
        state.pulsePizza = true;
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

    root.querySelectorAll("[data-toggle-extras]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.showExtras = true;
        render();
      });
    });

    root.querySelectorAll("[data-file]").forEach(input => {
      input.addEventListener("change", () => {
        const kind = input.getAttribute("data-file");
        const file = input.files && input.files[0];
        if (!file) return;
        if (file.size > MAX_FILE_BYTES) {
          state.submitError = "Файлът „" + file.name + "“ надвишава лимита от 5 MB.";
          input.value = "";
          render();
          return;
        }
        state.submitError = "";
        if (kind === "photo") {
          if (state.photoPreviewUrl) URL.revokeObjectURL(state.photoPreviewUrl);
          state.photoFile = file;
          state.photoPreviewUrl = URL.createObjectURL(file);
        } else {
          state.cvFile = file;
        }
        state.pulsePizza = true;
        render();
      });
    });

    root.querySelectorAll("[data-clear-file]").forEach(btn => {
      btn.addEventListener("click", () => {
        const kind = btn.getAttribute("data-clear-file");
        if (kind === "photo") {
          if (state.photoPreviewUrl) URL.revokeObjectURL(state.photoPreviewUrl);
          state.photoFile = null;
          state.photoPreviewUrl = "";
        } else {
          state.cvFile = null;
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
        if (target > state.maxLayer) {
          state.maxLayer = target;
          state.freshLayer = target;
        }
        state.step = target;
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    root.querySelectorAll("[data-go]").forEach(btn => {
      btn.addEventListener("click", () => {
        const target = Number(btn.getAttribute("data-go"));
        if (target === state.step) return;
        if (target > state.step) {
          const errs = validateStep(state.step);
          if (Object.keys(errs).length) {
            state.errors = errs;
            render();
            return;
          }
          if (target > state.maxLayer) {
            state.maxLayer = target;
            state.freshLayer = target;
          }
        }
        state.errors = {};
        state.submitError = "";
        state.step = target;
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
        state.photoPreviewUrl = "";
        state.cvFile = null;
        state.form = createEmptyForm();
        state.step = 1;
        state.maxLayer = 1;
        state.freshLayer = 1;
        state.showExtras = false;
        state.errors = {};
        state.submitError = "";
        state.submittedRef = "";
        state.duplicateMessage = "";
        state.honeypot = "";
        state.openedAt = Date.now();
        render();
        window.scrollTo(0, 0);
      });
    });
  }

  async function handleSubmit() {
    if (state.submitting) return;
    if (state.honeypot.trim() !== "") {
      state.submittedRef = "PL-" + Math.floor(1000 + Math.random() * 9000);
      render();
      window.scrollTo(0, 0);
      return;
    }

    const errs = validateStep(null);
    state.errors = errs;
    if (Object.keys(errs).length) {
      if (errs.city || errs.stores) state.step = 1;
      else if (errs.startDate) state.step = 2;
      else state.step = 4;
      render();
      const first = document.querySelector(".field-err");
      if (first) first.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    if (!state.liveBackend) {
      state.submittedRef = "PL-" + Math.floor(1000 + Math.random() * 9000);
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
        if (!state.cities.some(c => c.name === state.form.city)) {
          state.form.city = state.cities[0].name;
          state.form.stores = [];
          state.form.anyStore = true;
        }
        render();
      }
    } catch (_) {
      // Статичен fallback за GitHub Pages преглед
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    render();
    loadLiveStores();
  });
})();
