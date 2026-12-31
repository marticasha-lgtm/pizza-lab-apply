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
    step: 1,
    cities: FALLBACK_CITIES.slice(),
    liveBackend: false,
    submitting: false,
    submitError: "",
    submittedRef: "",
    duplicateMessage: "",
    storeSearch: "",
    errors: {},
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
      city: (state.cities && state.cities[0] ? state.cities[0].name : "София"),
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

  function getCityObj(cityName) {
    return state.cities.find(c => c.name === cityName) || state.cities[0] || { name: "София", stores: [] };
  }

  function findLabel(list, id) {
    const item = list.find(x => x.id === id);
    return item ? item.label : id;
  }

  function validateStep(stepNum) {
    const f = state.form;
    const errs = {};
    const checkAll = stepNum == null;

    if (checkAll || stepNum === 1) {
      if (f.name.trim().length < 3) errs.name = "Въведи име и фамилия.";
      if (!isValidPhone(f.phone)) errs.phone = "Въведи валиден мобилен телефон (напр. 0888 123 456).";
      const ageNum = Number(f.age);
      if (!f.age || !Number.isFinite(ageNum) || ageNum < 14 || ageNum > 80) {
        errs.age = "Възраст (14–80).";
      }
    }
    if (checkAll || stepNum === 2) {
      if (!f.city) errs.city = "Избери град.";
      if (!f.anyStore && f.stores.length === 0) {
        errs.stores = "Избери поне един обект или отбележи „Няма значение“.";
      }
    }
    if (checkAll || stepNum === 3) {
      if (f.startWhen === "date" && !f.startDate) {
        errs.startDate = "Избери ориентировъчна дата за старт.";
      }
    }
    if (checkAll || stepNum === 6) {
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
            '<span class="pl-step-badge">' + (isDone ? 'ГОТОВО ✓' : (state.step + ' / 6')) + '</span>' +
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
    return '' +
      '<section class="pl-brand-hero">' +
        '<div class="pl-hero-eyebrow"><span class="pl-eyebrow-mark" aria-hidden="true"></span><span>' + totalStores + ' обекта в ' + state.cities.length + ' града · под 2 мин.</span></div>' +
        '<h1 class="pl-hero-title">Стани част от екипа на <span>PizzaLab</span></h1>' +
        '<p class="pl-hero-sub">Без нужен опит — попълни 6 кратки въпроса от телефона и ще ти се обадим до 24–48 часа.</p>' +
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

  function renderCardProgress(stepLabel) {
    return '' +
      '<div class="dialog-progress" aria-label="Стъпка ' + state.step + ' от 6">' +
        '<div class="dialog-progress-head">' +
          '<span>' + esc(stepLabel) + '</span>' +
          '<span>Стъпка ' + state.step + ' / 6</span>' +
        '</div>' +
        '<div class="dialog-progress-track">' +
          [1, 2, 3, 4, 5, 6].map(n => {
            const cls = n < state.step ? " is-done" : (n === state.step ? " is-active" : "");
            return '<span class="dialog-progress-seg' + cls + '"></span>';
          }).join("") +
        '</div>' +
      '</div>';
  }

  function renderCrumbs() {
    const f = state.form;
    const step = state.step;
    const crumbs = [];

    if (step > 1 && f.name.trim()) {
      crumbs.push({ s: 1, txt: f.name.trim() + (f.age ? ", " + f.age + " г." : "") });
    }
    if (step > 2 && f.city) {
      const storeLabel = f.anyStore || !f.stores.length
        ? "всеки обект"
        : (f.stores.length === 1 ? ((getCityObj(f.city).stores.find(x => x.id === f.stores[0]) || {}).label || f.stores[0]) : f.stores.length + " обекта");
      crumbs.push({ s: 2, txt: f.city + " · " + storeLabel });
    }
    if (step > 3) {
      crumbs.push({ s: 3, txt: findLabel(OPTIONS.workloads, f.workload) + " · " + findLabel(OPTIONS.shifts, f.shift) });
    }
    if (step > 4) {
      crumbs.push({ s: 4, txt: findLabel(OPTIONS.experiences, f.experience) });
    }
    if (step > 5) {
      const files = [state.photoFile ? "Снимка ✓" : "", state.cvFile ? "CV ✓" : ""].filter(Boolean).join(", ") || "Без файлове";
      crumbs.push({ s: 5, txt: files });
    }

    if (!crumbs.length) return "";
    return '<div class="dialog-history">' +
      crumbs.map(c =>
        '<button type="button" class="dialog-crumb" data-go="' + c.s + '">' +
          '<span class="dialog-crumb-txt">' + esc(c.txt) + '</span>' +
          '<span class="dialog-crumb-edit" aria-hidden="true">✎</span>' +
        '</button>'
      ).join("") +
    '</div>';
  }

  function renderStepCard() {
    const f = state.form;
    const e = state.errors;
    const ageNum = Number(f.age);
    const isMinor = f.age && Number.isFinite(ageNum) && ageNum >= 14 && ageNum < 18;
    const errBanner = state.submitError
      ? '<div class="api-error-banner" role="alert">' + esc(state.submitError) + '</div>'
      : '';

    if (state.step === 1) {
      return renderBrandHero() +
        '<div class="dialog-card">' +
          renderCardProgress("Въпрос 1 · Контакт") +
          '<h2 class="dialog-title">Как се казваш и къде да ти звъннем?</h2>' +
          '<p class="dialog-hint">Остави актуален телефон за кратко интервю.</p>' +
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
            '<button type="button" class="btn-primary" data-next="2">Продължи →</button>' +
          '</div>' +
        '</div>';
    }

    if (state.step === 2) {
      const cityObj = getCityObj(f.city);
      if (f.city !== cityObj.name) f.city = cityObj.name;
      const q = state.storeSearch.trim().toLowerCase();
      const filteredStores = cityObj.stores.filter(s =>
        !q || s.label.toLowerCase().includes(q) || (s.addr || "").toLowerCase().includes(q)
      );

      return '' +
        '<div class="dialog-card">' +
          renderCardProgress("Въпрос 2 · Локация") +
          '<h2 class="dialog-title">В кой град и обект искаш да работиш?</h2>' +
          '<p class="dialog-hint">Можеш да избереш един, няколко или „Няма значение“.</p>' +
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
              '<span class="field-label"><span>Предпочитан обект в ' + esc(f.city) + '</span><span class="field-opt">може и повече от 1</span></span>' +
              '<div class="store-box">' +
                '<button type="button" class="store-item' + (f.anyStore ? ' is-selected' : '') + '" data-any-store="1">' +
                  '<div><div class="store-item-name">Няма значение — най-удобният свободен обект</div><div class="store-item-addr">Екипът ще ти предложи най-близкия до теб в ' + esc(f.city) + '</div></div>' +
                  '<span class="store-check" aria-hidden="true">' + (f.anyStore ? '✓' : '') + '</span>' +
                '</button>' +
                (cityObj.stores.length > 5
                  ? '<input type="search" id="inpStoreSearch" class="input" style="padding:10px 13px;font-size:13.5px;" placeholder="Търси квартал или мол (напр. Парадайс)…" value="' + esc(state.storeSearch) + '" />'
                  : '') +
                '<div class="store-list">' +
                  filteredStores.map(s => {
                    const sel = !f.anyStore && f.stores.includes(s.id);
                    const badge = s.status === "opening" ? '<span class="store-opening-tag">Скоро отваря</span>' : '';
                    return '<button type="button" class="store-item' + (sel ? ' is-selected' : '') + '" data-store="' + esc(s.id) + '">' +
                      '<div><div class="store-item-name">' + esc(s.label) + badge + '</div><div class="store-item-addr">' + esc(s.addr || "") + '</div></div>' +
                      '<span class="store-check" aria-hidden="true">' + (sel ? '✓' : '') + '</span>' +
                    '</button>';
                  }).join("") +
                '</div>' +
              '</div>' +
              (e.stores ? '<div class="field-err">' + esc(e.stores) + '</div>' : '') +
            '</div>' +
          '</div>' +
          '<div class="action-bar">' +
            '<button type="button" class="btn-secondary" data-go="1" aria-label="Назад">←</button>' +
            '<button type="button" class="btn-primary" data-next="3">Напред към смените →</button>' +
          '</div>' +
        '</div>';
    }

    if (state.step === 3) {
      return '' +
        '<div class="dialog-card">' +
          renderCardProgress("Въпрос 3 · График") +
          '<h2 class="dialog-title">Каква позиция, график и старт ти пасват?</h2>' +
          '<p class="dialog-hint">Съобразяваме смените с лекции, училище и свободно време.</p>' +
          '<div class="field-stack">' +
            '<div class="field">' +
              '<span class="field-label"><span>За коя позиция кандидатстваш?</span></span>' +
              '<div class="choice-grid is-single-col">' +
                OPTIONS.positions.map(p =>
                  '<button type="button" class="choice-card' + (f.position === p.id ? ' is-selected' : '') + '" data-pick="position" data-val="' + esc(p.id) + '">' +
                    '<span class="choice-card-title">' + esc(p.label) + '</span>' +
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
                    '<span class="choice-card-title">' + esc(w.label) + '</span>' +
                    '<span class="choice-card-sub">' + esc(w.sub) + '</span>' +
                  '</button>'
                ).join("") +
              '</div>' +
            '</div>' +
            '<div class="field">' +
              '<span class="field-label"><span>Предпочитана смяна<span class="req-star">*</span></span></span>' +
              '<div class="choice-grid">' +
                OPTIONS.shifts.map(sh =>
                  '<button type="button" class="choice-card' + (f.shift === sh.id ? ' is-selected' : '') + '" data-pick="shift" data-val="' + esc(sh.id) + '">' +
                    '<span class="choice-card-title">' + esc(sh.label) + '</span>' +
                    '<span class="choice-card-sub">' + esc(sh.sub) + '</span>' +
                  '</button>'
                ).join("") +
              '</div>' +
            '</div>' +
            '<div class="field">' +
              '<span class="field-label"><span>Кога можеш да започнеш?<span class="req-star">*</span></span></span>' +
              '<div class="chip-grid">' +
                OPTIONS.startOptions.map(s =>
                  '<button type="button" class="chip' + (f.startWhen === s.id ? ' is-selected' : '') + '" data-pick="startWhen" data-val="' + esc(s.id) + '">' +
                    esc(s.label) +
                  '</button>'
                ).join("") +
              '</div>' +
              (f.startWhen === "date"
                ? '<input id="inpStartDate" data-bind="startDate" type="date" class="input" style="margin-top:6px;" value="' + esc(f.startDate) + '" />'
                : '') +
              (e.startDate ? '<div class="field-err">' + esc(e.startDate) + '</div>' : '') +
            '</div>' +
          '</div>' +
          '<div class="action-bar">' +
            '<button type="button" class="btn-secondary" data-go="2" aria-label="Назад">←</button>' +
            '<button type="button" class="btn-primary" data-next="4">Напред към опита →</button>' +
          '</div>' +
        '</div>';
    }

    if (state.step === 4) {
      return '' +
        '<div class="dialog-card">' +
          renderCardProgress("Въпрос 4 · Опит") +
          '<h2 class="dialog-title">Имаш ли предишен опит?</h2>' +
          '<p class="dialog-hint">Никакъв проблем, ако нямаш — обучаваме те от нулата и обучението е платено.</p>' +
          '<div class="field-stack">' +
            '<div class="choice-grid is-single-col">' +
              OPTIONS.experiences.map(ex =>
                '<button type="button" class="choice-card' + (f.experience === ex.id ? ' is-selected' : '') + '" data-pick="experience" data-val="' + esc(ex.id) + '">' +
                  '<span class="choice-card-title">' + esc(ex.label) + '</span>' +
                  '<span class="choice-card-sub">' + esc(ex.sub) + '</span>' +
                '</button>'
              ).join("") +
            '</div>' +
            '<div class="field">' +
              '<label class="field-label" for="inpExpNote"><span>Няколко думи за теб</span><span class="field-opt">по избор</span></label>' +
              '<textarea id="inpExpNote" data-bind="experienceNote" class="textarea" maxlength="800" placeholder="Къде си работил или кога си най-свободен?">' + esc(f.experienceNote) + '</textarea>' +
            '</div>' +
          '</div>' +
          '<div class="action-bar">' +
            '<button type="button" class="btn-secondary" data-go="3" aria-label="Назад">←</button>' +
            '<button type="button" class="btn-primary" data-next="5">Снимка и CV →</button>' +
          '</div>' +
        '</div>';
    }

    if (state.step === 5) {
      return '' +
        '<div class="dialog-card">' +
          renderCardProgress("Въпрос 5 · Файлове") +
          '<h2 class="dialog-title">Искаш ли да прикачиш снимка или CV?</h2>' +
          '<p class="dialog-hint">По избор е (до 5 MB) — ако нямаш CV под ръка, просто продължи.</p>' +
          errBanner +
          '<div class="field-stack">' +
            '<div class="upload-grid">' +
              '<div class="upload-zone">' +
                (state.photoFile
                  ? (state.photoPreviewUrl ? '<img class="upload-preview-thumb" src="' + esc(state.photoPreviewUrl) + '" alt="Снимка" />' : '') +
                    '<div class="upload-file-badge">' + esc(state.photoFile.name) + '</div>' +
                    '<div class="upload-sub">' + esc(formatBytes(state.photoFile.size)) + '</div>' +
                    '<button type="button" class="upload-remove" data-clear-file="photo">Премахни</button>'
                  : '<input type="file" accept="image/jpeg,image/png,image/webp" id="inpPhoto" data-file="photo" aria-label="Качи снимка" />' +
                    '<span class="upload-icon" aria-hidden="true">' + ICONS.camera + '</span>' +
                    '<div class="upload-title">Снимка</div>' +
                    '<div class="upload-sub">Камера или галерия</div>') +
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
                    '<div class="upload-sub">PDF, Word или снимка</div>') +
              '</div>' +
            '</div>' +
            '<div class="field">' +
              '<label class="field-label" for="inpReferral"><span>Препоръчан от приятел в PizzaLab?</span><span class="field-opt">по избор</span></label>' +
              '<input id="inpReferral" data-bind="referral" type="text" class="input" maxlength="120" placeholder="Име на колегата" value="' + esc(f.referral) + '" />' +
            '</div>' +
          '</div>' +
          '<div class="action-bar">' +
            '<button type="button" class="btn-secondary" data-go="4" aria-label="Назад">←</button>' +
            '<button type="button" class="btn-primary" data-next="6">Финална стъпка →</button>' +
          '</div>' +
        '</div>';
    }

    return '' +
      '<div class="dialog-card">' +
        renderCardProgress("Финал · Преглед") +
        '<h2 class="dialog-title">Супер! Провери и изпрати</h2>' +
        '<p class="dialog-hint">Натисни върху някое от балончетата горе, ако искаш да поправиш отговор.</p>' +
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
          '<button type="button" class="btn-secondary" data-go="5" aria-label="Назад"' + (state.submitting ? ' disabled' : '') + '>←</button>' +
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
    const bodyHtml = isDone
      ? renderSuccessCard()
      : (renderCrumbs() + renderStepCard());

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
        render();
      });
    });

    root.querySelectorAll("[data-any-store]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.form.anyStore = true;
        state.form.stores = [];
        delete state.errors.stores;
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
        state.step = target;
        render();
        window.scrollTo(0, 0);
      });
    });

    root.querySelectorAll("[data-go]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.errors = {};
        state.submitError = "";
        state.step = Number(btn.getAttribute("data-go"));
        render();
        window.scrollTo(0, 0);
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
      if (errs.name || errs.phone || errs.age) state.step = 1;
      else if (errs.city || errs.stores) state.step = 2;
      else if (errs.startDate) state.step = 3;
      else state.step = 6;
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
