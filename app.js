(function () {
  "use strict";

  const DATA = window.PL_APPLY_DATA;
  const ROUTING = window.PL_ROUTING;

  const state = {
    variant: "craft", // "craft" (4 стъпки ★) | "dialog" (Сглоби си пица) | "dark" (1 страница)
    clean: false,
    cleanFromUrl: false,
    frame: "phone",   // "phone" | "wide"
    craftStep: 1,     // 1..4
    dialogStep: 1,    // 1..4 (Тесто -> Сос -> Топинги -> В пещта)
    pizzaMaxLayer: 1,
    pizzaFreshLayer: 1,
    pizzaPulse: false,
    pizzaShowExtras: false,
    submittedRef: null,
    submittedEntry: null,
    storeSearch: "",
    errors: {},
    formOpenedAt: Date.now(),
    honeypot: "",
    hrTab: "inbox",   // "inbox" | "moved" | "stores"
    hrProfile: "admin",
    form: createEmptyForm()
  };

  function createEmptyForm() {
    const cities = DATA.getCities();
    return {
      name: "",
      phone: "",
      age: "",
      email: "",
      city: cities.length ? cities[0].name : "София",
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
      photoMeta: null, // { name, size, dataUrl }
      cvMeta: null,    // { name, size }
      source: "poster_store",
      gdpr: false
    };
  }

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

  function getCities() {
    return DATA.getCities();
  }

  function getCityObj(cityName) {
    const cities = getCities();
    return cities.find(c => c.name === cityName) || cities[0] || { name: "София", stores: [] };
  }

  function getTotalStoreCount() {
    return getCities().reduce((acc, c) => acc + c.stores.length, 0);
  }

  function updateHrBadge() {
    const inbox = ROUTING.loadInbox();
    const pending = inbox.filter(x => x.inboxStatus === "new").length;
    const moved = ROUTING.loadMovedCandidates().length;
    const badge = document.getElementById("hrCountBadge");
    if (badge) badge.textContent = String(pending);
    const ic = document.getElementById("hrInboxCount");
    if (ic) ic.textContent = String(inbox.length);
    const mc = document.getElementById("hrMovedCount");
    if (mc) mc.textContent = String(moved);
  }

  function computeCompletionPct() {
    const f = state.form;
    const checks = [
      f.name.trim().length >= 3,
      isValidPhone(f.phone),
      Number(f.age) >= 14 && Number(f.age) <= 80,
      Boolean(f.gdpr)
    ];
    const done = checks.filter(Boolean).length;
    return Math.round((done / checks.length) * 100);
  }

  function validateFields(keys) {
    const f = state.form;
    const errs = {};
    const check = k => !keys || keys.includes(k);

    if (check("name") && f.name.trim().length < 3) {
      errs.name = "Въведи име и фамилия.";
    }
    if (check("phone") && !isValidPhone(f.phone)) {
      errs.phone = "Въведи валиден мобилен телефон (напр. 0888 123 456).";
    }
    if (check("age")) {
      const a = Number(f.age);
      if (!f.age || !Number.isFinite(a) || a < 14 || a > 80) {
        errs.age = "Възраст (14–80).";
      }
    }
    if (check("city") && !f.city) {
      errs.city = "Избери град.";
    }
    if (check("stores") && !f.anyStore && f.stores.length === 0) {
      errs.stores = "Избери поне един обект или отбележи „Няма значение“.";
    }
    if (check("startDate") && f.startWhen === "date" && !f.startDate) {
      errs.startDate = "Избери ориентировъчна дата за старт.";
    }
    if (check("gdpr") && !f.gdpr) {
      errs.gdpr = "Необходимо е съгласие за обработка на данните, за да изпратиш кандидатурата.";
    }
    return errs;
  }

  function summaryRowsHtml() {
    const f = state.form;
    const pos = (DATA.positions.find(x => x.id === f.position) || DATA.positions[0]).label;
    const wl = (DATA.workloads.find(x => x.id === f.workload) || {}).label || "—";
    const sh = (DATA.shifts.find(x => x.id === f.shift) || {}).label || "—";
    const ex = (DATA.experiences.find(x => x.id === f.experience) || {}).label || "—";
    const st = f.startWhen === "date"
      ? (f.startDate || "Конкретна дата")
      : ((DATA.startOptions.find(x => x.id === f.startWhen) || {}).label || "—");
    const loc = f.anyStore || !f.stores.length
      ? (f.city + " (всеки удобен обект)")
      : (f.city + " · " + f.stores.map(id => {
          const s = getCityObj(f.city).stores.find(x => x.id === id);
          return s ? s.label : id;
        }).join(", "));
    const files = [
      f.photoMeta ? "Снимка (" + f.photoMeta.name + ")" : "",
      f.cvMeta ? "CV (" + f.cvMeta.name + ")" : ""
    ].filter(Boolean).join(" · ") || "Не са прикачени";

    const rows = [
      ["Кандидат", (f.name.trim() || "—") + (f.age ? ", " + f.age + " г." : "")],
      ["Телефон", f.phone.trim() || "—"],
      ["Позиция", pos],
      ["Локация", loc],
      ["График", wl + " · " + sh],
      ["Старт", st],
      ["Опит", ex],
      ["Файлове", files]
    ];
    return '<div class="summary-list">' + rows.map(([k, v]) =>
      '<div class="summary-row"><span class="summary-k">' + esc(k) + '</span><span class="summary-v">' + esc(v) + '</span></div>'
    ).join("") + '</div>';
  }

  /* ---------- Reusable Field Blocks ---------- */

  function renderPersonalFields() {
    const f = state.form;
    const e = state.errors;
    const ageNum = Number(f.age);
    const isMinor = f.age && Number.isFinite(ageNum) && ageNum >= 14 && ageNum < 18;
    return '' +
      '<div class="field-stack">' +
        '<input type="text" class="hp-field" tabindex="-1" autocomplete="off" name="website" data-hp="1" value="' + esc(state.honeypot) + '" aria-hidden="true" />' +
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
      '</div>';
  }

  function renderLocationFields() {
    const f = state.form;
    const e = state.errors;
    const cities = getCities();
    const singleCity = cities.length === 1;
    const cityObj = getCityObj(f.city);
    if (f.city !== cityObj.name) f.city = cityObj.name;
    const q = state.storeSearch.trim().toLowerCase();
    const filteredStores = cityObj.stores.filter(s =>
      !q || s.label.toLowerCase().includes(q) || s.addr.toLowerCase().includes(q)
    );

    const cityChips = cities.map(c =>
      '<button type="button" class="chip' + (f.city === c.name ? ' is-selected' : '') + '" data-city="' + esc(c.name) + '">' +
        esc(c.name) + ' (' + c.stores.length + ')' +
      '</button>'
    ).join("");

    const storeItems = filteredStores.map(s => {
      const sel = !f.anyStore && f.stores.includes(s.id);
      const openingTag = s.status === "opening" ? '<span class="store-opening-tag">Скоро отваря</span>' : '';
      return '<button type="button" class="store-item' + (sel ? ' is-selected' : '') + '" data-store="' + esc(s.id) + '">' +
        '<div><div class="store-item-name">' + esc(s.label) + openingTag + '</div><div class="store-item-addr">' + esc(s.addr) + '</div></div>' +
        '<span class="store-check" aria-hidden="true">' + (sel ? '✓' : '') + '</span>' +
      '</button>';
    }).join("");

    return '' +
      '<div class="field-stack">' +
        (!singleCity
          ? '<div class="field">' +
              '<span class="field-label"><span>Град<span class="req-star">*</span></span></span>' +
              '<div class="chip-grid">' + cityChips + '</div>' +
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
              ? '<input type="search" class="input" id="storeSearchInp" data-store-search="1" placeholder="Търси квартал или мол (напр. Парадайс)…" value="' + esc(state.storeSearch) + '" style="padding:10px 13px;font-size:13.5px;" />'
              : '') +
            '<div class="store-list">' +
              (storeItems || '<div class="field-opt" style="padding:8px 4px;">Няма намерен обект за „' + esc(state.storeSearch) + '“.</div>') +
            '</div>' +
          '</div>' +
          (e.stores ? '<div class="field-err">' + esc(e.stores) + '</div>' : '') +
        '</div>' +
      '</div>';
  }

  function renderScheduleFields() {
    const f = state.form;
    const e = state.errors;
    return '' +
      '<div class="field-stack">' +
        '<div class="field">' +
          '<span class="field-label"><span>За коя позиция кандидатстваш?</span></span>' +
          '<div class="choice-grid is-single-col">' +
            DATA.positions.map(p =>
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
            DATA.workloads.map(w =>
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
            DATA.shifts.map(s =>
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
            DATA.startOptions.map(o =>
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
      '</div>';
  }

  function renderExperienceAndUploads() {
    const f = state.form;
    return '' +
      '<div class="field-stack">' +
        '<div class="field">' +
          '<span class="field-label"><span>Предишен опит</span></span>' +
          '<div class="choice-grid is-single-col">' +
            DATA.experiences.map(ex =>
              '<button type="button" class="choice-card' + (f.experience === ex.id ? ' is-selected' : '') + '" data-pick="experience" data-val="' + esc(ex.id) + '">' +
                '<div class="choice-card-top"><span class="choice-card-title">' + esc(ex.label) + '</span><span class="choice-check" aria-hidden="true">✓</span></div>' +
                '<span class="choice-card-sub">' + esc(ex.sub) + '</span>' +
              '</button>'
            ).join("") +
          '</div>' +
        '</div>' +
        '<div class="field">' +
          '<span class="field-label"><span>Снимка и/или CV</span><span class="field-opt">по избор</span></span>' +
          '<div class="upload-grid">' +
            '<div class="upload-zone">' +
              (f.photoMeta
                ? '<img class="upload-preview-thumb" src="' + esc(f.photoMeta.dataUrl) + '" alt="Снимка" />' +
                  '<div class="upload-file-badge">' + esc(f.photoMeta.name) + '</div>' +
                  '<button type="button" class="upload-remove" data-clear-file="photo">Премахни</button>'
                : '<input type="file" accept="image/*" id="inpPhoto" data-file="photo" aria-label="Качи снимка" />' +
                  '<span class="upload-icon" aria-hidden="true">' + STUDIO_ICONS.camera + '</span>' +
                  '<div class="upload-title">Качи снимка</div>' +
                  '<div class="upload-sub">Селфи или портрет (JPG / PNG)</div>') +
            '</div>' +
            '<div class="upload-zone">' +
              (f.cvMeta
                ? '<span class="upload-icon" aria-hidden="true">' + STUDIO_ICONS.file + '</span>' +
                  '<div class="upload-file-badge">' + esc(f.cvMeta.name) + '</div>' +
                  '<div class="upload-sub">' + esc(formatBytes(f.cvMeta.size)) + '</div>' +
                  '<button type="button" class="upload-remove" data-clear-file="cv">Премахни</button>'
                : '<input type="file" accept=".pdf,.doc,.docx,image/*" id="inpCv" data-file="cv" aria-label="Качи CV" />' +
                  '<span class="upload-icon" aria-hidden="true">' + STUDIO_ICONS.file + '</span>' +
                  '<div class="upload-title">Качи CV</div>' +
                  '<div class="upload-sub">PDF, Word или снимка</div>') +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="field">' +
          '<label class="field-label" for="inpExpNote"><span>Разкажи ни накратко за теб</span><span class="field-opt">по избор</span></label>' +
          '<textarea id="inpExpNote" data-bind="experienceNote" class="textarea" placeholder="Напр. уча редовно, свободен съм следобед и уикендите…">' + esc(f.experienceNote) + '</textarea>' +
        '</div>' +
        '<div class="field">' +
          '<label class="field-label" for="inpReferral"><span>Имаш ли приятел в PizzaLab?</span><span class="field-opt">по избор</span></label>' +
          '<input id="inpReferral" data-bind="referral" type="text" class="input" placeholder="Име на колегата, който те препоръча" value="' + esc(f.referral) + '" />' +
        '</div>' +
      '</div>';
  }

  function renderSourceAndConsent() {
    const f = state.form;
    const e = state.errors;
    return '' +
      '<div class="field-stack">' +
        '<div class="field">' +
          '<span class="field-label"><span>Откъде разбра за нас?</span><span class="field-opt">помага на екипа ни</span></span>' +
          '<div class="chip-grid">' +
            DATA.hearAbout.map(h =>
              '<button type="button" class="chip' + (f.source === h.id ? ' is-selected' : '') + '" data-pick="source" data-val="' + esc(h.id) + '">' +
                esc(h.label) +
              '</button>'
            ).join("") +
          '</div>' +
        '</div>' +
        '<label class="consent-box">' +
          '<input type="checkbox" id="inpGdpr" data-check="gdpr"' + (f.gdpr ? ' checked' : '') + ' />' +
          '<span>Съгласен(а) съм ' + esc(DATA.brand.company) + ' (PizzaLab) да обработва предоставените от мен данни за целите на подбора и да се свърже с мен по телефон или Viber/имейл.</span>' +
        '</label>' +
        (e.gdpr ? '<div class="field-err">' + esc(e.gdpr) + '</div>' : '') +
      '</div>';
  }

  const STUDIO_ICONS = {
    meal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L2 19h20L12 2z"/><circle cx="12" cy="14" r="1.2" fill="currentColor"/><circle cx="9.5" cy="11" r="1" fill="currentColor"/><circle cx="14.5" cy="11.5" r="1" fill="currentColor"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    learn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>',
    trend: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>',
    file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/><path d="M9 13h6"/><path d="M9 17h4"/></svg>',
    phone: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1V20a1 1 0 01-1 1C10.61 21 3 13.39 3 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.46.57 3.58a1 1 0 01-.25 1.01l-2.2 2.2z"/></svg>',
    mail: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>'
  };

  function renderPlHeader(pillText) {
    return '' +
      '<header class="pl-header">' +
        '<div class="pl-header-inner">' +
          '<img src="assets/logo-dark.png" alt="PizzaLab" class="pl-header-logo" />' +
          '<div class="pl-header-right">' +
            '<span class="pl-hiring-pill"><span class="pl-live-dot" aria-hidden="true"></span><span>Кариери</span></span>' +
            '<span class="pl-header-pill">' + esc(pillText || "2 МИН.") + '</span>' +
          '</div>' +
        '</div>' +
      '</header>';
  }

  function renderPlFooter() {
    return '' +
      '<footer class="pl-footer-clean">' +
        '<div class="pl-footer-inner">' +
          '<div class="pl-footer-contacts">' +
            '<a class="pl-footer-pill" href="tel:070042888">' + STUDIO_ICONS.phone + '<span>0700 42 888</span></a>' +
            '<a class="pl-footer-pill" href="mailto:help@pizzalab.bg">' + STUDIO_ICONS.mail + '<span>help@pizzalab.bg</span></a>' +
          '</div>' +
          '<div class="pl-footer-legal">PizzaLab · ' + esc(DATA.brand.company) + ' · Защита на личните данни</div>' +
        '</div>' +
      '</footer>';
  }

  function formatCitiesBadge(timeTxt) {
    const cities = getCities();
    const totalStores = getTotalStoreCount();
    if (cities.length === 1) {
      return totalStores + " обекта в " + cities[0].name + " · " + timeTxt;
    }
    return totalStores + " обекта в " + cities.length + " града · " + timeTxt;
  }

  function renderModernBrandHero(subtitle) {
    const iconMap = { pizza: "meal", clock: "clock", learn: "learn", trend: "trend" };
    return '' +
      '<section class="pl-brand-hero">' +
        '<div class="pl-hero-eyebrow"><span class="pl-eyebrow-mark" aria-hidden="true"></span><span>' + esc(formatCitiesBadge("под 2 мин.")) + '</span></div>' +
        '<h1 class="pl-hero-title">Стани част от екипа на <span>PizzaLab</span></h1>' +
        '<p class="craft-hero-sub">' + esc(subtitle || "Без нужен опит — попълни формата в 4 бързи стъпки от телефона и ще ти се обадим до 24–48 часа.") + '</p>' +
        '<div class="pl-perks-grid">' +
          DATA.perks.map(p =>
            '<div class="pl-perk-chip">' +
              '<span class="pl-perk-icon" aria-hidden="true">' + (STUDIO_ICONS[iconMap[p.icon]] || STUDIO_ICONS.meal) + '</span>' +
              '<span class="pl-perk-txt">' + esc(p.title) + '</span>' +
            '</div>'
          ).join("") +
        '</div>' +
      '</section>';
  }

  function renderPlStepper(step) {
    const items = [
      { n: 1, lbl: "За теб", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M5 20c1.5-3.5 4.2-5 7-5s5.5 1.5 7 5"/></svg>' },
      { n: 2, lbl: "Обект", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6-5.4-6-10a6 6 0 1112 0c0 4.6-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/></svg>' },
      { n: 3, lbl: "Опит и CV", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="7" width="16" height="13" rx="2"/><path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2"/><path d="M4 12h16"/></svg>' },
      { n: 4, lbl: "Изпрати", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>' }
    ];
    return '<div class="pl-stepper" aria-label="Стъпки на кандидатстване">' +
      items.map((it, idx) => {
        const cls = it.n < step ? " is-done" : (it.n === step ? " is-active" : "");
        const iconHtml = it.n < step
          ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>'
          : it.svg;
        return '' +
          '<button type="button" class="pl-step-node' + cls + '" data-craft-jump="' + it.n + '">' +
            '<span class="pl-step-circle">' + iconHtml + '</span>' +
            '<span class="pl-step-lbl">' + esc(it.lbl) + '</span>' +
          '</button>' +
          (idx < items.length - 1 ? '<span class="pl-step-line' + (it.n < step ? ' is-done' : '') + '" aria-hidden="true"></span>' : '');
      }).join("") +
    '</div>';
  }

  function renderSuccessView() {
    const f = state.form;
    const isPizza = state.variant === "dialog";
    return '' +
      renderPlHeader("ГОТОВО ✓") +
      '<div class="pl-container pl-main-pad">' +
        '<div class="success-card">' +
          (isPizza
            ? '<div class="success-pizza-badge">' + renderStudioPizzaSvg(4, true) + '<span class="success-check-dot" aria-hidden="true">✓</span></div>'
            : '<div class="success-ring" aria-hidden="true">✓</div>') +
          '<h1 class="success-title">' + (isPizza ? 'Твоята PizzaLab рецепта е приета!' : 'Кандидатурата е изпратена!') + '</h1>' +
          '<p class="success-sub">Благодарим ти, <strong>' + esc(f.name.trim()) + '</strong>! Екипът Човешки ресурси на PizzaLab ще прегледа кандидатурата ти и ще ти се обади до 24–48 часа.</p>' +
          '<div class="success-ref">' + (isPizza ? 'Поръчка #' : 'Номер на заявка: ') + esc(state.submittedRef) + '</div>' +
          summaryRowsHtml() +
          '<div class="success-actions">' +
            (!state.cleanFromUrl ? '<button type="button" class="btn-primary" data-action="open-hr-preview">Виж в HR кутията (разпределение)</button>' : '') +
            '<button type="button" class="btn-secondary" data-action="reset-form">' + (isPizza ? 'Сглоби нова тестова кандидатура' : 'Пусни нова тестова кандидатура') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      renderPlFooter();
  }

  /* ========================================================================
     VARIANT 1 (DEFAULT ★) — PizzaLab 4 стъпки (чист модерен стил без снимки)
     ======================================================================== */
  function renderCraftVariant() {
    const step = state.craftStep;
    const singleCity = getCities().length === 1;

    let bodyHtml = "";
    if (step === 1) {
      bodyHtml = '' +
        '<div class="form-card">' +
          '<div class="section-head">' +
            '<div class="section-kicker">Стъпка 1 от 4</div>' +
            '<h2 class="section-title">Попълнете данните</h2>' +
            '<p class="section-sub">Остави актуален контакт, за да ти звъннем за кратко интервю.</p>' +
          '</div>' +
          renderPersonalFields() +
          '<div class="action-bar">' +
            '<button type="button" class="btn-primary" data-craft-next="2">Продължи към обект →</button>' +
          '</div>' +
        '</div>';
    } else if (step === 2) {
      bodyHtml = '' +
        '<div class="form-card">' +
          '<div class="section-head">' +
            '<div class="section-kicker">Стъпка 2 от 4</div>' +
            '<h2 class="section-title">' + (singleCity ? ('Обект в ' + esc(state.form.city) + ' и смени') : 'Град, обект и смени') + '</h2>' +
            '<p class="section-sub">Избери удобен обект, позиция и какъв график търсиш.</p>' +
          '</div>' +
          renderLocationFields() +
          '<div style="height:18px;border-bottom:1px solid #EFEFEB;margin-bottom:18px;"></div>' +
          renderScheduleFields() +
          '<div class="action-bar">' +
            '<button type="button" class="btn-secondary" data-craft-go="1">← Назад</button>' +
            '<button type="button" class="btn-primary" data-craft-next="3">Опит и CV →</button>' +
          '</div>' +
        '</div>';
    } else if (step === 3) {
      bodyHtml = '' +
        '<div class="form-card">' +
          '<div class="section-head">' +
            '<div class="section-kicker">Стъпка 3 от 4</div>' +
            '<h2 class="section-title">Опит, снимка и CV</h2>' +
            '<p class="section-sub">Не е нужен предишен опит — фирменото обучение се заплаща.</p>' +
          '</div>' +
          renderExperienceAndUploads() +
          '<div class="action-bar">' +
            '<button type="button" class="btn-secondary" data-craft-go="2">← Назад</button>' +
            '<button type="button" class="btn-primary" data-craft-next="4">Към преглед →</button>' +
          '</div>' +
        '</div>';
    } else {
      bodyHtml = '' +
        '<div class="form-card">' +
          '<div class="section-head">' +
            '<div class="section-kicker">Стъпка 4 от 4</div>' +
            '<h2 class="section-title">Провери и изпрати</h2>' +
            '<p class="section-sub">Готово е — можеш да цъкнеш предишна стъпка горе за редакция.</p>' +
          '</div>' +
          summaryRowsHtml() +
          '<div style="height:14px;"></div>' +
          renderSourceAndConsent() +
          '<div class="action-bar">' +
            '<button type="button" class="btn-secondary" data-craft-go="3">← Назад</button>' +
            '<button type="button" class="btn-primary" data-action="submit">Изпрати кандидатура</button>' +
          '</div>' +
        '</div>';
    }

    return '' +
      renderPlHeader(step + " / 4") +
      '<div class="pl-container pl-main-pad">' +
        (step === 1 ? renderModernBrandHero() : '') +
        renderPlStepper(step) +
        bodyHtml +
      '</div>' +
      renderPlFooter();
  }

  /* ========================================================================
     VARIANT 3 — PizzaLab 1 страница (чист модерен стил без снимки)
     ======================================================================== */
  function renderDarkVariant() {
    const pct = computeCompletionPct();
    return '' +
      renderPlHeader(pct + "%") +
      '<div class="dark-progress-sticky">' +
        '<div class="dark-progress-row">' +
          '<span>ПОПЪЛНЕНА КАНДИДАТУРА</span>' +
          '<span id="darkPctText" style="color:#CC1C22;">' + pct + '%</span>' +
        '</div>' +
        '<div class="dark-progress-track">' +
          '<div class="dark-progress-fill" id="darkPctFill" style="width:' + pct + '%;"></div>' +
        '</div>' +
      '</div>' +
      '<div class="pl-container">' +
        renderModernBrandHero("Попълни всички данни на една страница — без нужда от предишен опит.") +
        '<div class="form-card">' +
          '<div class="section-head">' +
            '<div class="section-kicker">01 · Лични данни</div>' +
            '<h2 class="section-title">Попълнете данните</h2>' +
          '</div>' +
          renderPersonalFields() +
        '</div>' +
        '<div class="form-card">' +
          '<div class="section-head">' +
            '<div class="section-kicker">02 · Локация и график</div>' +
            '<h2 class="section-title">Град, обект и смени</h2>' +
          '</div>' +
          renderLocationFields() +
          '<div style="height:16px;"></div>' +
          renderScheduleFields() +
        '</div>' +
        '<div class="form-card">' +
          '<div class="section-head">' +
            '<div class="section-kicker">03 · Опит и файлове</div>' +
            '<h2 class="section-title">Опит, снимка и CV</h2>' +
          '</div>' +
          renderExperienceAndUploads() +
        '</div>' +
        '<div class="form-card">' +
          '<div class="section-head">' +
            '<div class="section-kicker">04 · Финал</div>' +
            '<h2 class="section-title">Източник и съгласие</h2>' +
          '</div>' +
          renderSourceAndConsent() +
        '</div>' +
      '</div>' +
      '<div class="dark-sticky-cta">' +
        '<div class="dark-sticky-cta-inner">' +
          '<button type="button" class="btn-primary" style="width:100%;" data-action="submit">Изпрати кандидатура</button>' +
        '</div>' +
      '</div>' +
      renderPlFooter();
  }

  /* ========================================================================
     VARIANT 1 (DEFAULT) — PizzaLab „Сглоби си работата като пица“ (v6)
     ======================================================================== */
  function renderStudioPizzaSvg(layerCount, isDone) {
    const f = state.form;
    const fresh = isDone ? 0 : state.pizzaFreshLayer;
    const popCls = !isDone && state.pizzaPulse ? " is-pop" : "";
    const isManager = f.position === "manager";
    const hasExtra = Boolean(f.photoMeta || f.cvMeta);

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
        '<path d="M90 42 C108 42 121 49 129 61 C138 73 139 90 133 105 C127 121 113 134 96 137 C78 140 60 132 50 118 C40 103 40 83 48 67 C56 51 72 42 90 42 Z" fill="#FFF7D6" />' +
        '<circle cx="67" cy="65" r="14" fill="#FFFBEF" opacity="0.85" />' +
        '<circle cx="112" cy="70" r="13" fill="#FFFBEF" opacity="0.85" />' +
        '<circle cx="109" cy="111" r="14" fill="#FFFBEF" opacity="0.85" />' +
        '<circle cx="69" cy="109" r="12" fill="#FFFBEF" opacity="0.85" />' +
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
        '<path d="M92 52 C100 50 105 56 101 64 C94 65 89 59 92 52 Z" fill="#16A34A" />' +
        '<path d="M51 86 C56 80 64 82 64 90 C57 94 50 92 51 86 Z" fill="#16A34A" />' +
        '<path d="M123 94 C130 92 134 99 128 106 C121 106 118 99 123 94 Z" fill="#16A34A" />' +
        '<path d="M84 121 C91 118 97 123 93 131 C86 132 81 127 84 121 Z" fill="#16A34A" />' +
        '<circle cx="82" cy="61" r="2.6" fill="#FBCB31" />' +
        '<circle cx="117" cy="92" r="2.6" fill="#FBCB31" />' +
        '<circle cx="77" cy="119" r="2.6" fill="#FBCB31" />' +
        (hasExtra ? '<circle cx="101" cy="79" r="3" fill="#16A34A" /><circle cx="79" cy="99" r="3" fill="#FBCB31" />' : '') +
      '</g>') : '';

    const ovenLayer = layerCount >= 4 ? ('' +
      '<g class="pz-layer' + (fresh === 4 ? ' is-fresh' : '') + '">' +
        '<g stroke="#78350F" stroke-width="1.2" opacity="0.22" stroke-linecap="round">' +
          '<line x1="90" y1="22" x2="90" y2="158" />' +
          '<line x1="31" y1="56" x2="149" y2="124" />' +
          '<line x1="149" y1="56" x2="31" y2="124" />' +
        '</g>' +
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

  function getStudioLocationShort() {
    const f = state.form;
    const cityObj = getCityObj(f.city);
    if (f.anyStore || !f.stores.length) return f.city + " · Всеки обект";
    if (f.stores.length === 1) {
      const st = cityObj.stores.find(x => x.id === f.stores[0]);
      return f.city + " · " + (st ? st.label : f.stores[0]);
    }
    return f.city + " · " + f.stores.length + " обекта";
  }

  function getStudioPersonShort() {
    const f = state.form;
    const nm = f.name.trim();
    if (!nm && !f.age) return "";
    return (nm || "Кандидат") + (f.age ? ", " + f.age + " г." : "");
  }

  function renderStudioPizzaBoard() {
    const f = state.form;
    const step = state.dialogStep;
    const wlObj = DATA.workloads.find(x => x.id === f.workload) || DATA.workloads[0];
    const wlShort = wlObj.label.replace(" часа", " ч.");
    const shLabel = (DATA.shifts.find(x => x.id === f.shift) || DATA.shifts[0]).label;
    const posShort = f.position === "manager" ? "Управител" : "Инсайдър";
    const expLabel = (DATA.experiences.find(x => x.id === f.experience) || DATA.experiences[0]).label;
    const personTxt = getStudioPersonShort();
    const pct = Math.min(100, Math.round((state.pizzaMaxLayer / 4) * 100));

    const l1Val = getStudioLocationShort();
    const l2Val = state.pizzaMaxLayer >= 2 ? (wlShort + " · " + shLabel) : "";
    const l3Val = state.pizzaMaxLayer >= 3 ? (posShort + " · " + expLabel) : "";
    const layers = [
      { n: 1, name: "Тесто" },
      { n: 2, name: "Сос" },
      { n: 3, name: "Топинги" },
      { n: 4, name: "Изпечи" }
    ];

    return '' +
      '<section class="pizza-stage" aria-label="Твоята PizzaLab рецепта">' +
        '<div class="pizza-stage-top">' +
          '<div class="pizza-plate-wrap">' +
            renderStudioPizzaSvg(state.pizzaMaxLayer, false) +
            '<span class="pizza-pct-pill">' + pct + '% готова</span>' +
          '</div>' +
          '<div class="recipe-ticket">' +
            '<div class="recipe-kicker"><span>Твоята рецепта</span><span>' + step + ' / 4</span></div>' +
            '<button type="button" class="recipe-line' + (step === 1 ? ' is-active' : '') + '" data-dialog-go="1">' +
              '<span class="recipe-dot is-l1"></span>' +
              '<span class="recipe-k">Тесто:</span>' +
              '<span class="recipe-v">' + esc(l1Val) + '</span>' +
            '</button>' +
            '<button type="button" class="recipe-line' + (step === 2 ? ' is-active' : '') + '" data-dialog-go="2">' +
              '<span class="recipe-dot' + (state.pizzaMaxLayer >= 2 ? ' is-l2' : '') + '"></span>' +
              '<span class="recipe-k">Сос:</span>' +
              '<span class="recipe-v' + (l2Val ? '' : ' is-empty') + '">' + esc(l2Val || "Избери график…") + '</span>' +
            '</button>' +
            '<button type="button" class="recipe-line' + (step === 3 ? ' is-active' : '') + '" data-dialog-go="3">' +
              '<span class="recipe-dot' + (state.pizzaMaxLayer >= 3 ? ' is-l3' : '') + '"></span>' +
              '<span class="recipe-k">Топинг:</span>' +
              '<span class="recipe-v' + (l3Val ? '' : ' is-empty') + '">' + esc(l3Val || "Избери позиция…") + '</span>' +
            '</button>' +
            '<button type="button" class="recipe-line' + (step === 4 ? ' is-active' : '') + '" data-dialog-go="4">' +
              '<span id="recipePersonDot" class="recipe-dot' + (personTxt ? ' is-l4' : '') + '"></span>' +
              '<span class="recipe-k">За:</span>' +
              '<span id="recipePersonVal" class="recipe-v' + (personTxt ? '' : ' is-empty') + '">' + esc(personTxt || "Твоето име…") + '</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="pizza-layers-nav" role="tablist" aria-label="Слоеве на кандидатурата">' +
          layers.map(l => {
            const cls = l.n === step ? " is-active" : (l.n < step || l.n <= state.pizzaMaxLayer ? " is-done" : "");
            const mark = (l.n < step || (l.n <= state.pizzaMaxLayer && l.n !== step)) ? "✓" : (l.n + ".");
            return '<button type="button" class="layer-tab' + cls + '" data-dialog-go="' + l.n + '">' +
              '<span class="layer-tab-num">' + mark + '</span><span>' + esc(l.name) + '</span>' +
            '</button>';
          }).join("") +
        '</div>' +
      '</section>';
  }

  function renderDialogVariant() {
    const f = state.form;
    const e = state.errors;
    const step = state.dialogStep;
    const iconMap = { pizza: "meal", clock: "clock", learn: "learn", trend: "trend" };

    const heroHtml = step === 1 ? ('' +
      '<section class="pl-brand-hero">' +
        '<div class="pl-hero-eyebrow"><span class="pl-eyebrow-mark" aria-hidden="true"></span><span>' + esc(formatCitiesBadge("под 60 сек.")) + '</span></div>' +
        '<h1 class="pl-hero-title">Сглоби си работата <span>като пица</span></h1>' +
        '<p class="craft-hero-sub" style="margin-bottom:0;">Избери съставките си с няколко клика — без скучни анкети и без нужен опит.</p>' +
      '</section>') : '';

    const perksBelowHtml = step === 1 ? ('' +
      '<div class="pl-perks-grid" style="margin-top:12px;">' +
        DATA.perks.map(p =>
          '<div class="pl-perk-chip">' +
            '<span class="pl-perk-icon" aria-hidden="true">' + (STUDIO_ICONS[iconMap[p.icon]] || STUDIO_ICONS.meal) + '</span>' +
            '<span class="pl-perk-txt">' + esc(p.title) + '</span>' +
          '</div>'
        ).join("") +
      '</div>') : '';

    let cardHtml = "";
    if (step === 1) {
      cardHtml = '' +
        '<div class="builder-card">' +
          '<div class="layer-head"><span class="layer-badge">Слой 1 · Тестото</span></div>' +
          '<h2 class="layer-title">Къде да разточим тестото?</h2>' +
          '<p class="layer-hint">Избери град и удобен обект (или остави „Няма значение“).</p>' +
          renderLocationFields() +
          '<div class="action-bar">' +
            '<button type="button" class="btn-primary" data-dialog-next="2">Добави соса →</button>' +
          '</div>' +
        '</div>' +
        perksBelowHtml;
    } else if (step === 2) {
      cardHtml = '' +
        '<div class="builder-card">' +
          '<div class="layer-head"><span class="layer-badge is-sauce">Слой 2 · Сосът</span></div>' +
          '<h2 class="layer-title">Какъв ритъм и смени ти пасват?</h2>' +
          '<p class="layer-hint">Съобразяваме графика с лекции, училище и свободно време.</p>' +
          '<div class="field-stack">' +
            '<div class="field">' +
              '<span class="field-label"><span>Заетост</span></span>' +
              '<div class="chip-grid">' +
                DATA.workloads.map(w =>
                  '<button type="button" class="chip' + (f.workload === w.id ? ' is-selected' : '') + '" data-pick="workload" data-val="' + esc(w.id) + '">' +
                    esc(w.label) +
                  '</button>'
                ).join("") +
              '</div>' +
            '</div>' +
            '<div class="field">' +
              '<span class="field-label"><span>Предпочитана смяна</span></span>' +
              '<div class="choice-grid">' +
                DATA.shifts.map(s =>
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
                DATA.startOptions.map(o =>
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
            '<button type="button" class="btn-secondary" data-dialog-go="1">←</button>' +
            '<button type="button" class="btn-primary" data-dialog-next="3">Сложи топингите →</button>' +
          '</div>' +
        '</div>';
    } else if (step === 3) {
      const extrasOpen = state.pizzaShowExtras || Boolean(f.experienceNote.trim() || f.referral.trim());
      cardHtml = '' +
        '<div class="builder-card">' +
          '<div class="layer-head"><span class="layer-badge is-toppings">Слой 3 · Топингите</span></div>' +
          '<h2 class="layer-title">Каква роля и опит добавяш?</h2>' +
          '<p class="layer-hint">Не е нужен опит — обучаваме те от нулата и обучението се заплаща.</p>' +
          '<div class="field-stack">' +
            '<div class="field">' +
              '<span class="field-label"><span>Позиция</span></span>' +
              '<div class="choice-grid is-single-col">' +
                DATA.positions.map(p =>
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
                DATA.experiences.map(ex =>
                  '<button type="button" class="choice-card' + (f.experience === ex.id ? ' is-selected' : '') + '" data-pick="experience" data-val="' + esc(ex.id) + '">' +
                    '<div class="choice-card-top"><span class="choice-card-title">' + esc(ex.label) + '</span><span class="choice-check" aria-hidden="true">✓</span></div>' +
                    '<span class="choice-card-sub">' + esc(ex.sub) + '</span>' +
                  '</button>'
                ).join("") +
              '</div>' +
            '</div>' +
            '<div class="field">' +
              '<span class="field-label"><span>Екстра топинги: снимка / CV</span><span class="field-opt">по избор</span></span>' +
              '<div class="upload-grid">' +
                '<div class="upload-zone">' +
                  (f.photoMeta
                    ? '<img class="upload-preview-thumb" src="' + esc(f.photoMeta.dataUrl) + '" alt="Снимка" />' +
                      '<div class="upload-file-badge">' + esc(f.photoMeta.name) + '</div>' +
                      '<button type="button" class="upload-remove" data-clear-file="photo">Премахни</button>'
                    : '<input type="file" accept="image/*" id="inpPhoto" data-file="photo" aria-label="Качи снимка" />' +
                      '<span class="upload-icon" aria-hidden="true">' + STUDIO_ICONS.camera + '</span>' +
                      '<div class="upload-title">Снимка</div>' +
                      '<div class="upload-sub">Камера / галерия</div>') +
                '</div>' +
                '<div class="upload-zone">' +
                  (f.cvMeta
                    ? '<span class="upload-icon" aria-hidden="true">' + STUDIO_ICONS.file + '</span>' +
                      '<div class="upload-file-badge">' + esc(f.cvMeta.name) + '</div>' +
                      '<div class="upload-sub">' + esc(formatBytes(f.cvMeta.size)) + '</div>' +
                      '<button type="button" class="upload-remove" data-clear-file="cv">Премахни</button>'
                    : '<input type="file" accept=".pdf,.doc,.docx,image/*" id="inpCv" data-file="cv" aria-label="Качи CV" />' +
                      '<span class="upload-icon" aria-hidden="true">' + STUDIO_ICONS.file + '</span>' +
                      '<div class="upload-title">CV файл</div>' +
                      '<div class="upload-sub">PDF / Word / снимка</div>') +
                '</div>' +
              '</div>' +
            '</div>' +
            (extrasOpen
              ? '<div class="field">' +
                  '<label class="field-label" for="inpExpNote"><span>Няколко думи за теб</span><span class="field-opt">по избор</span></label>' +
                  '<textarea id="inpExpNote" data-bind="experienceNote" class="textarea" placeholder="Къде си работил или какво търсиш?">' + esc(f.experienceNote) + '</textarea>' +
                '</div>' +
                '<div class="field">' +
                  '<label class="field-label" for="inpReferral"><span>Приятел в PizzaLab?</span><span class="field-opt">по избор</span></label>' +
                  '<input id="inpReferral" data-bind="referral" type="text" class="input" placeholder="Име на колегата" value="' + esc(f.referral) + '" />' +
                '</div>'
              : '<button type="button" class="extras-toggle" data-toggle-extras="1"><span>+ Бележка или приятел в PizzaLab</span><span class="field-opt">по избор</span></button>') +
          '</div>' +
          '<div class="action-bar">' +
            '<button type="button" class="btn-secondary" data-dialog-go="2">←</button>' +
            '<button type="button" class="btn-primary" data-dialog-next="4">Сложи в пещта →</button>' +
          '</div>' +
        '</div>';
    } else {
      cardHtml = '' +
        '<div class="builder-card">' +
          '<div class="layer-head"><span class="layer-badge is-oven">Слой 4 · В пещта!</span></div>' +
          '<h2 class="layer-title">Още 10 секунди и рецептата е готова!</h2>' +
          '<p class="layer-hint">Остави контакт, за да ти се обадим до 24–48 часа за кратко интервю.</p>' +
          renderPersonalFields() +
          '<div style="height:14px;"></div>' +
          renderSourceAndConsent() +
          '<div class="action-bar">' +
            '<button type="button" class="btn-secondary" data-dialog-go="3">←</button>' +
            '<button type="button" class="btn-primary" data-action="submit">Изпечи и изпрати →</button>' +
          '</div>' +
        '</div>';
    }

    return '' +
      renderPlHeader("СЛОЙ " + step + " / 4") +
      '<div class="pl-container dialog-wrap">' +
        heroHtml +
        renderStudioPizzaBoard() +
        cardHtml +
      '</div>' +
      renderPlFooter();
  }

  /* ---------- Render & Live Event Binding ---------- */

  function render() {
    const shell = document.getElementById("appShell");
    shell.setAttribute("data-variant", state.variant);

    if (state.submittedRef) {
      shell.innerHTML = renderSuccessView();
    } else if (state.variant === "dark") {
      shell.innerHTML = renderDarkVariant();
    } else if (state.variant === "dialog") {
      shell.innerHTML = renderDialogVariant();
    } else {
      shell.innerHTML = renderCraftVariant();
    }

    state.pizzaFreshLayer = 0;
    state.pizzaPulse = false;
    bindShellEvents(shell);
    syncStudioBar();
  }

  function updateLiveIndicators() {
    const pct = computeCompletionPct();
    const t = document.getElementById("darkPctText");
    const f = document.getElementById("darkPctFill");
    if (t) t.textContent = pct + "%";
    if (f) f.style.width = pct + "%";

    const rEl = document.getElementById("recipePersonVal");
    const rDot = document.getElementById("recipePersonDot");
    const txt = getStudioPersonShort();
    if (rEl) {
      rEl.textContent = txt || "Твоето име…";
      rEl.className = "recipe-v" + (txt ? "" : " is-empty");
    }
    if (rDot) {
      rDot.className = "recipe-dot" + (txt ? " is-l4" : "");
    }

    const slot = document.getElementById("minorNoticeSlot");
    if (slot) {
      const a = Number(state.form.age);
      const isMinor = state.form.age && Number.isFinite(a) && a >= 14 && a < 18;
      slot.innerHTML = isMinor
        ? '<div class="minor-banner"><strong>За кандидати под 18 г.:</strong> Приемаме ученици на 4/6 ч. с писмено съгласие от родител и без смени след 22:00 ч.</div>'
        : '';
    }
  }

  function bindShellEvents(shell) {
    shell.querySelectorAll("[data-hp]").forEach(el => {
      el.addEventListener("input", () => { state.honeypot = el.value; });
    });

    shell.querySelectorAll("[data-bind]").forEach(el => {
      const key = el.getAttribute("data-bind");
      el.addEventListener("input", () => {
        let v = el.value;
        if (key === "phone") {
          v = formatPhone(v);
          el.value = v;
        }
        state.form[key] = v;
        if (state.errors[key]) {
          delete state.errors[key];
          const errEl = el.parentElement.querySelector(".field-err");
          if (errEl) errEl.remove();
        }
        updateLiveIndicators();
      });
    });

    shell.querySelectorAll("[data-check]").forEach(el => {
      const key = el.getAttribute("data-check");
      el.addEventListener("change", () => {
        state.form[key] = el.checked;
        if (state.errors[key]) {
          delete state.errors[key];
          render();
          return;
        }
        updateLiveIndicators();
      });
    });

    shell.querySelectorAll("[data-city]").forEach(btn => {
      btn.addEventListener("click", () => {
        const nextCity = btn.getAttribute("data-city");
        if (state.form.city !== nextCity) {
          state.form.city = nextCity;
          state.form.anyStore = true;
          state.form.stores = [];
          state.storeSearch = "";
          delete state.errors.stores;
        }
        state.pizzaPulse = true;
        render();
      });
    });

    shell.querySelectorAll("[data-any-store]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.form.anyStore = true;
        state.form.stores = [];
        delete state.errors.stores;
        state.pizzaPulse = true;
        render();
      });
    });

    shell.querySelectorAll("[data-store]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-store");
        state.form.anyStore = false;
        const idx = state.form.stores.indexOf(id);
        if (idx === -1) state.form.stores.push(id);
        else state.form.stores.splice(idx, 1);
        if (!state.form.stores.length) state.form.anyStore = true;
        delete state.errors.stores;
        state.pizzaPulse = true;
        render();
      });
    });

    const searchInp = shell.querySelector("[data-store-search]");
    if (searchInp) {
      searchInp.addEventListener("input", () => {
        const pos = searchInp.selectionStart;
        state.storeSearch = searchInp.value;
        render();
        const fresh = document.getElementById("storeSearchInp");
        if (fresh) {
          fresh.focus();
          try { fresh.setSelectionRange(pos, pos); } catch (_) {}
        }
      });
    }

    shell.querySelectorAll("[data-pick]").forEach(btn => {
      btn.addEventListener("click", () => {
        const field = btn.getAttribute("data-pick");
        const val = btn.getAttribute("data-val");
        state.form[field] = val;
        if (field === "startWhen" && val !== "date") {
          state.form.startDate = "";
          delete state.errors.startDate;
        }
        state.pizzaPulse = true;
        render();
      });
    });

    shell.querySelectorAll("[data-toggle-extras]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.pizzaShowExtras = true;
        render();
      });
    });

    shell.querySelectorAll("[data-file]").forEach(inp => {
      const kind = inp.getAttribute("data-file");
      inp.addEventListener("change", () => {
        const file = inp.files && inp.files[0];
        if (!file) return;
        if (kind === "photo") {
          const reader = new FileReader();
          reader.onload = () => {
            state.form.photoMeta = { name: file.name, size: file.size, dataUrl: String(reader.result || "") };
            state.pizzaPulse = true;
            render();
          };
          reader.readAsDataURL(file);
        } else {
          state.form.cvMeta = { name: file.name, size: file.size };
          state.pizzaPulse = true;
          render();
        }
      });
    });

    shell.querySelectorAll("[data-clear-file]").forEach(btn => {
      btn.addEventListener("click", e => {
        e.stopPropagation();
        const kind = btn.getAttribute("data-clear-file");
        if (kind === "photo") state.form.photoMeta = null;
        else state.form.cvMeta = null;
        render();
      });
    });

    shell.querySelectorAll("[data-craft-next]").forEach(btn => {
      btn.addEventListener("click", () => {
        const next = Number(btn.getAttribute("data-craft-next"));
        const keys = state.craftStep === 1 ? ["name", "phone", "age"] : (state.craftStep === 2 ? ["city", "stores", "startDate"] : []);
        const errs = validateFields(keys);
        state.errors = errs;
        if (Object.keys(errs).length) { render(); return; }
        state.craftStep = next;
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    shell.querySelectorAll("[data-craft-go]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.errors = {};
        state.craftStep = Number(btn.getAttribute("data-craft-go"));
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    shell.querySelectorAll("[data-craft-jump]").forEach(btn => {
      btn.addEventListener("click", () => {
        const target = Number(btn.getAttribute("data-craft-jump"));
        if (target < state.craftStep) {
          state.errors = {};
          state.craftStep = target;
          render();
        }
      });
    });

    shell.querySelectorAll("[data-dialog-next]").forEach(btn => {
      btn.addEventListener("click", () => {
        const next = Number(btn.getAttribute("data-dialog-next"));
        const keys = state.dialogStep === 1 ? ["city", "stores"]
          : state.dialogStep === 2 ? ["startDate"]
          : [];
        const errs = validateFields(keys);
        state.errors = errs;
        if (Object.keys(errs).length) { render(); return; }
        if (next > state.pizzaMaxLayer) {
          state.pizzaMaxLayer = next;
          state.pizzaFreshLayer = next;
        }
        state.dialogStep = next;
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    shell.querySelectorAll("[data-dialog-go]").forEach(btn => {
      btn.addEventListener("click", () => {
        const target = Number(btn.getAttribute("data-dialog-go"));
        if (target === state.dialogStep) return;
        if (target > state.dialogStep) {
          const keys = state.dialogStep === 1 ? ["city", "stores"]
            : state.dialogStep === 2 ? ["startDate"]
            : [];
          const errs = validateFields(keys);
          if (Object.keys(errs).length) {
            state.errors = errs;
            render();
            return;
          }
          if (target > state.pizzaMaxLayer) {
            state.pizzaMaxLayer = target;
            state.pizzaFreshLayer = target;
          }
        }
        state.errors = {};
        state.dialogStep = target;
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    shell.querySelectorAll('[data-action="submit"]').forEach(btn => {
      btn.addEventListener("click", handleSubmit);
    });
    shell.querySelectorAll('[data-action="reset-form"]').forEach(btn => {
      btn.addEventListener("click", () => {
        state.form = createEmptyForm();
        state.errors = {};
        state.submittedRef = null;
        state.submittedEntry = null;
        state.craftStep = 1;
        state.dialogStep = 1;
        state.pizzaMaxLayer = 1;
        state.pizzaFreshLayer = 1;
        state.pizzaShowExtras = false;
        state.formOpenedAt = Date.now();
        state.honeypot = "";
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
    shell.querySelectorAll('[data-action="open-hr-preview"]').forEach(btn => {
      btn.addEventListener("click", openHrModal);
    });
  }

  function handleSubmit() {
    // Анти-бот honeypot: ако бот е попълнил скритото поле, симулираме успех без запис
    if (state.honeypot.trim() !== "") {
      state.submittedRef = "PL-0000";
      render();
      return;
    }

    const errs = validateFields(null);
    state.errors = errs;
    if (Object.keys(errs).length) {
      if (state.variant === "craft") {
        if (errs.name || errs.phone || errs.age) state.craftStep = 1;
        else if (errs.city || errs.stores || errs.startDate) state.craftStep = 2;
      } else if (state.variant === "dialog") {
        if (errs.city || errs.stores) state.dialogStep = 1;
        else if (errs.startDate) state.dialogStep = 2;
        else state.dialogStep = 4;
      }
      render();
      const firstErr = document.querySelector(".field-err");
      if (firstErr) firstErr.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const refCode = "PL-" + Math.floor(1000 + Math.random() * 9000);
    const payload = DATA.toHrCandidatePayload(state.form, state.variant);
    const entry = ROUTING.submitToInbox(payload, refCode);
    updateHrBadge();
    state.submittedRef = refCode;
    state.submittedEntry = entry;
    render();
    window.scrollTo(0, 0);
  }

  /* ---------- Studio Bar & Universal QR Modal ---------- */

  function syncStudioBar() {
    document.querySelectorAll("[data-variant-btn]").forEach(btn => {
      const active = btn.getAttribute("data-variant-btn") === state.variant;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });
    document.body.classList.toggle("is-clean", state.clean);
    document.body.classList.toggle("frame-phone", state.frame === "phone");
    document.body.classList.toggle("frame-wide", state.frame === "wide");
    document.getElementById("studioBar").hidden = state.clean;
    document.getElementById("restoreBarBtn").hidden = !state.clean || state.cleanFromUrl;
    const fBtn = document.getElementById("frameToggleBtn");
    if (fBtn) fBtn.textContent = state.frame === "phone" ? "Цял екран" : "Рамка телефон";
  }

  function getActiveQrUrl() {
    const preset = document.getElementById("qrPresetSelect").value;
    const base = window.location.protocol.startsWith("http")
      ? (window.location.origin + window.location.pathname)
      : DATA.brand.defaultLiveUrl;
    if (preset === "current_clean") return base + "?v=" + state.variant + "&clean=1";
    if (preset === "hub") return base;
    if (preset === "future") return DATA.brand.futureHrUrl;
    const custom = (document.getElementById("qrCustomUrl").value || "").trim();
    return custom || DATA.brand.futureHrUrl;
  }

  function refreshQrCanvas() {
    const url = getActiveQrUrl();
    const urlEl = document.getElementById("qrUrlText");
    if (urlEl) urlEl.textContent = url;
    window.PL_QR.drawToCanvas(document.getElementById("qrCanvas"), url, { sizePx: 240, quiet: 4 });
  }

  function openQrModal() {
    document.getElementById("qrModal").hidden = false;
    refreshQrCanvas();
  }

  function closeQrModal() {
    document.getElementById("qrModal").hidden = true;
  }

  /* ---------- HR Inbox & MasterHub Dynamic Store Simulator ---------- */

  function populateHrSelects() {
    const profSel = document.getElementById("hrProfileSelect");
    if (profSel) {
      profSel.innerHTML = ROUTING.HR_PROFILES.map(u =>
        '<option value="' + esc(u.username) + '"' + (u.username === state.hrProfile ? ' selected' : '') + '>' + esc(u.fullName) + '</option>'
      ).join("");
    }
    const simHr = document.getElementById("simHr");
    if (simHr) {
      simHr.innerHTML = '<option value="">Неназначен (насочва към Админ)</option>' +
        ROUTING.HR_PROFILES.filter(u => u.role === "hr").map(u =>
          '<option value="' + esc(u.username) + '">' + esc(u.fullName) + '</option>'
        ).join("");
    }
  }

  function switchHrTab(tab) {
    state.hrTab = tab;
    document.querySelectorAll("[data-hr-tab]").forEach(b => {
      b.classList.toggle("is-active", b.getAttribute("data-hr-tab") === tab);
    });
    document.getElementById("hrTabInbox").hidden = tab !== "inbox";
    document.getElementById("hrTabMoved").hidden = tab !== "moved";
    document.getElementById("hrTabStores").hidden = tab !== "stores";
    renderHrModalContent();
  }

  function renderHrModalContent() {
    updateHrBadge();
    if (state.hrTab === "inbox") renderHrInboxTab();
    else if (state.hrTab === "moved") renderHrMovedTab();
    else renderSimStoresTab();
  }

  function renderHrInboxTab() {
    const all = ROUTING.loadInbox();
    const visible = all.filter(it => ROUTING.isVisibleToProfile(it, state.hrProfile));
    const wrap = document.getElementById("hrListWrap");
    const clearRow = document.getElementById("hrClearRow");
    clearRow.hidden = all.length === 0;

    if (!visible.length) {
      wrap.innerHTML = '<div style="padding:18px;border-radius:14px;background:#FAF6F0;border:1px solid #E5DDD2;text-align:center;font-size:13px;color:#5E564E;">' +
        (all.length
          ? 'Няма кандидатури за профил <strong>' + esc(ROUTING.getHrDisplayName(state.hrProfile)) + '</strong>. Смени профила горе или избери „Админ (всички обекти)“.'
          : 'Още няма пуснати тестови кандидатури. Попълни формата в който и да е вариант и натисни „Изпрати“.') +
      '</div>';
      return;
    }

    wrap.innerHTML = visible.map((item, idx) => {
      const c = item.payload;
      const qr = c.qrApplication || {};
      const r = item.routing || {};
      const warns = Array.isArray(item.warnings) ? item.warnings : [];
      const normPhone = ROUTING.normalizePhoneDigits(c.phone);
      const viberPhone = normPhone.startsWith("0") ? ("359" + normPhone.slice(1)) : normPhone;

      const statusPill = item.inboxStatus === "moved"
        ? '<span class="hr-status-tag is-moved">В „Хора за интервю“ ✓</span>'
        : (item.inboxStatus === "rejected"
          ? '<span class="hr-status-tag is-rejected">Отхвърлена</span>'
          : '<span class="hr-cand-pill">' + esc(c.source) + '</span>');

      const ownerLine = r.claimedBy
        ? ('<strong>Поет от:</strong> ' + esc(ROUTING.getHrDisplayName(r.claimedBy)))
        : (r.mode === "unassigned_admin"
          ? '<strong>Насочена към:</strong> ' + esc(ROUTING.getHrDisplayName("admin")) + ' (избери HR от „Пренасочи…“)'
          : '<strong>Споделена между:</strong> ' + (r.visibleToHrs || []).map(u => esc(ROUTING.getHrDisplayName(u))).join(", ") + ' (чака поемане)');

      const warnsHtml = warns.length
        ? '<div class="hr-warn-list">' + warns.map(w =>
            '<div class="hr-warn is-' + esc(w.level) + '"><strong>' + esc(w.label) + ':</strong> ' + esc(w.detail) + '</div>'
          ).join("") + '</div>'
        : '';

      const canClaim = item.inboxStatus === "new" && r.needsClaim && state.hrProfile !== "admin";
      const isClaimedByOther = r.claimedBy && state.hrProfile !== "admin" && r.claimedBy !== state.hrProfile;

      const actionsHtml = item.inboxStatus === "new"
        ? (isClaimedByOther
          ? '<div class="hr-card-actions"><span style="font-size:12px;font-weight:700;color:#655D55;">Заключена — обработва се от ' + esc(ROUTING.getHrDisplayName(r.claimedBy)) + '</span></div>'
          : '<div class="hr-card-actions">' +
              (canClaim ? '<button type="button" class="hr-act-btn is-claim" data-hr-claim="' + esc(item.id) + '">Поеми кандидата</button>' : '') +
              '<button type="button" class="hr-act-btn is-ok" data-hr-move="' + esc(item.id) + '">→ В „Хора за интервю“</button>' +
              '<a class="hr-act-btn" href="tel:' + esc(normPhone) + '">Обади се</a>' +
              '<a class="hr-act-btn" href="viber://chat?number=%2B' + esc(viberPhone) + '">Viber</a>' +
              '<select class="hr-act-btn" data-hr-reassign="' + esc(item.id) + '" aria-label="Пренасочи към друг HR">' +
                '<option value="">Пренасочи…</option>' +
                ROUTING.HR_PROFILES.filter(u => u.role === "hr").map(u =>
                  '<option value="' + esc(u.username) + '">' + esc(u.fullName) + '</option>'
                ).join("") +
              '</select>' +
              '<button type="button" class="hr-act-btn is-danger" data-hr-reject="' + esc(item.id) + '">Отхвърли</button>' +
            '</div>')
        : '';

      return '<div class="hr-cand-card">' +
        '<div class="hr-cand-top">' +
          '<span class="hr-cand-name">' + esc(c.name) + (c.age ? ' (' + c.age + ' г.)' : '') + (qr.under18 ? ' · <span style="color:#D62326;font-size:11.5px;">под 18 г.</span>' : '') + '</span>' +
          statusPill +
        '</div>' +
        '<div class="hr-cand-meta">' +
          '<strong>Позиция:</strong> ' + esc(qr.positionLabel || "Инсайдър") + ' · <strong>Тел:</strong> ' + esc(c.phone) + (c.email ? ' · ' + esc(c.email) : '') + '<br>' +
          '<strong>Обект:</strong> ' + esc(c.site) + (c.preferredSites && c.preferredSites.length > 1 ? ' (+' + (c.preferredSites.length - 1) + ' още)' : '') + '<br>' +
          '<strong>График:</strong> ' + esc(qr.workloadLabel || "") + ' · ' + esc(qr.shiftLabel || "") + ' · Старт: ' + esc(qr.startLabel || "") + '<br>' +
          '<strong>Опит:</strong> ' + esc(qr.experienceLabel || "") + (qr.hasPhoto ? ' · Снимка ✓' : '') + (qr.hasCv ? ' · CV ✓' : '') +
        '</div>' +
        warnsHtml +
        '<div class="hr-route-box">' + ownerLine + '<br><span style="color:#655D55;">' + esc(r.reason || "") + '</span></div>' +
        actionsHtml +
        (idx === 0 ? '<details style="margin-top:8px;"><summary style="font-size:12px;font-weight:700;cursor:pointer;color:#D62326;">Виж JSON за api.php / hr.php</summary><pre class="hr-json">' + esc(JSON.stringify({ ref: item.ref, routing: r, warnings: warns, candidate: c }, null, 2)) + '</pre></details>' : '') +
      '</div>';
    }).join("");

    wrap.querySelectorAll("[data-hr-claim]").forEach(btn => {
      btn.addEventListener("click", () => {
        ROUTING.claimEntry(btn.getAttribute("data-hr-claim"), state.hrProfile);
        renderHrModalContent();
      });
    });
    wrap.querySelectorAll("[data-hr-move]").forEach(btn => {
      btn.addEventListener("click", () => {
        ROUTING.moveEntryToHrCandidates(btn.getAttribute("data-hr-move"), state.hrProfile);
        renderHrModalContent();
      });
    });
    wrap.querySelectorAll("[data-hr-reject]").forEach(btn => {
      btn.addEventListener("click", () => {
        ROUTING.rejectEntry(btn.getAttribute("data-hr-reject"), "Отхвърлен от преглед", state.hrProfile);
        renderHrModalContent();
      });
    });
    wrap.querySelectorAll("[data-hr-reassign]").forEach(sel => {
      sel.addEventListener("change", () => {
        if (!sel.value) return;
        ROUTING.reassignEntry(sel.getAttribute("data-hr-reassign"), sel.value);
        renderHrModalContent();
      });
    });
  }

  function renderHrMovedTab() {
    const moved = ROUTING.loadMovedCandidates();
    const wrap = document.getElementById("hrMovedWrap");
    if (!moved.length) {
      wrap.innerHTML = '<div style="padding:18px;border-radius:14px;background:#FAF6F0;border:1px solid #E5DDD2;text-align:center;font-size:13px;color:#5E564E;">Все още няма прехвърлени кандидати. Натисни „→ В Хора за интервю“ върху някоя заявка във входящата кутия.</div>';
      return;
    }
    wrap.innerHTML = moved.map(c =>
      '<div class="hr-cand-card">' +
        '<div class="hr-cand-top">' +
          '<span class="hr-cand-name">' + esc(c.name) + (c.age ? ' (' + c.age + ' г.)' : '') + '</span>' +
          '<span class="hr-status-tag is-moved">' + esc(c.status) + '</span>' +
        '</div>' +
        '<div class="hr-cand-meta">' +
          '<strong>Обект:</strong> ' + esc(c.site) + ' · <strong>Отговорен HR:</strong> ' + esc(ROUTING.getHrDisplayName(c.assignedHr)) + '<br>' +
          '<strong>Тел:</strong> ' + esc(c.phone) + ' · <strong>Източник:</strong> ' + esc(c.source) + '<br>' +
          '<strong>Бележка:</strong> ' + esc(c.notes) +
        '</div>' +
      '</div>'
    ).join("");
  }

  function renderSimStoresTab() {
    const stores = ROUTING.loadMasterHubStores();
    const list = document.getElementById("simStoresList");
    const sorted = stores.slice().sort((a, b) => Number(b.id) - Number(a.id));
    list.innerHTML = '<div style="font-size:12px;font-weight:700;margin-bottom:6px;color:#4D463F;">Активни и предстоящи обекти в MasterHub (' + stores.length + '):</div>' +
      '<div style="max-height:220px;overflow-y:auto;border:1px solid #E5DDD2;border-radius:12px;background:#FFFFFF;">' +
      sorted.map(s =>
        '<div class="sim-store-row">' +
          '<div><strong>' + esc(s.name) + '</strong> · ' + esc(s.city) + (s.status === "opening" ? '<span class="store-opening-tag">Скоро отваря</span>' : '') + '</div>' +
          '<div style="color:#655D55;text-align:right;">' + esc(ROUTING.getHrDisplayName(s.hr || "admin")) + '</div>' +
        '</div>'
      ).join("") +
      '</div>';
  }

  function openHrModal() {
    populateHrSelects();
    document.getElementById("hrModal").hidden = false;
    renderHrModalContent();
  }

  function closeHrModal() {
    document.getElementById("hrModal").hidden = true;
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function init() {
    const params = new URLSearchParams(window.location.search);
    const v = (params.get("v") || "").toLowerCase();
    if (v === "2" || v === "dark") state.variant = "dark";
    else if (v === "3" || v === "dialog" || v === "pizza") state.variant = "dialog";
    else if (v === "1" || v === "craft") state.variant = "craft";
    if (params.get("clean") === "1") {
      state.clean = true;
      state.cleanFromUrl = true;
    }

    document.querySelectorAll("[data-variant-btn]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.variant = btn.getAttribute("data-variant-btn");
        state.errors = {};
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    document.getElementById("frameToggleBtn").addEventListener("click", () => {
      state.frame = state.frame === "phone" ? "wide" : "phone";
      syncStudioBar();
    });
    document.getElementById("hideBarBtn").addEventListener("click", () => {
      state.clean = true;
      syncStudioBar();
    });
    document.getElementById("restoreBarBtn").addEventListener("click", () => {
      state.clean = false;
      syncStudioBar();
    });

    document.getElementById("openQrBtn").addEventListener("click", openQrModal);
    document.getElementById("closeQrBtn").addEventListener("click", closeQrModal);
    document.getElementById("qrModal").addEventListener("click", e => {
      if (e.target.id === "qrModal") closeQrModal();
    });
    document.getElementById("qrPresetSelect").addEventListener("change", () => {
      const isCustom = document.getElementById("qrPresetSelect").value === "custom";
      document.getElementById("qrCustomWrap").hidden = !isCustom;
      refreshQrCanvas();
    });
    document.getElementById("qrCustomUrl").addEventListener("input", refreshQrCanvas);

    document.getElementById("downloadQrPosterBtn").addEventListener("click", async () => {
      const url = getActiveQrUrl();
      const canvas = await window.PL_QR.drawPoster(url, { logoSrc: "assets/logo-dark.png" });
      canvas.toBlob(blob => { if (blob) downloadBlob(blob, "pizza-lab-karieri-plakat-A4.png"); }, "image/png");
    });
    document.getElementById("downloadQrPngBtn").addEventListener("click", () => {
      const url = getActiveQrUrl();
      const hi = document.createElement("canvas");
      window.PL_QR.drawToCanvas(hi, url, { sizePx: 1200, quiet: 4 });
      hi.toBlob(blob => { if (blob) downloadBlob(blob, "pizza-lab-apply-qr.png"); }, "image/png");
    });
    document.getElementById("downloadQrSvgBtn").addEventListener("click", () => {
      const svg = window.PL_QR.toSvg(getActiveQrUrl(), { quiet: 4 });
      downloadBlob(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }), "pizza-lab-apply-qr.svg");
    });
    document.getElementById("copyQrUrlBtn").addEventListener("click", async () => {
      const btn = document.getElementById("copyQrUrlBtn");
      try {
        await navigator.clipboard.writeText(getActiveQrUrl());
        btn.textContent = "Копирано ✓";
        setTimeout(() => { btn.textContent = "Копирай линка"; }, 1800);
      } catch (_) {}
    });

    document.getElementById("openHrBtn").addEventListener("click", openHrModal);
    document.getElementById("closeHrBtn").addEventListener("click", closeHrModal);
    document.getElementById("hrModal").addEventListener("click", e => {
      if (e.target.id === "hrModal") closeHrModal();
    });
    document.querySelectorAll("[data-hr-tab]").forEach(b => {
      b.addEventListener("click", () => switchHrTab(b.getAttribute("data-hr-tab")));
    });
    document.getElementById("hrProfileSelect").addEventListener("change", e => {
      state.hrProfile = e.target.value;
      renderHrInboxTab();
    });
    document.getElementById("clearHrBtn").addEventListener("click", () => {
      ROUTING.clearAllDemoData();
      renderHrModalContent();
    });
    document.getElementById("simStoreForm").addEventListener("submit", e => {
      e.preventDefault();
      try {
        const added = ROUTING.addSimulatedMasterHubStore({
          code: document.getElementById("simCode").value,
          shortName: document.getElementById("simShortName").value,
          city: document.getElementById("simCity").value,
          address: document.getElementById("simAddr").value,
          status: document.getElementById("simStatus").value,
          hrUsername: document.getElementById("simHr").value
        });
        document.getElementById("simCode").value = String(Number(added.id) + 1);
        document.getElementById("simShortName").value = "";
        document.getElementById("simCity").value = "";
        document.getElementById("simAddr").value = "";
        renderSimStoresTab();
        render();
      } catch (err) {
        alert(err.message || "Грешка при добавяне на обект.");
      }
    });
    document.getElementById("resetSimStoresBtn").addEventListener("click", () => {
      ROUTING.resetSimulatedStores();
      renderSimStoresTab();
      render();
    });

    populateHrSelects();
    updateHrBadge();
    render();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
