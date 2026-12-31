// Pizza Lab — Данни, позиции и мапер за бъдещо вграждане към HR (динамични обекти от MasterHub)
window.PL_APPLY_DATA = {
  brand: {
    name: "Pizza Lab",
    company: "„Фили Вайб“ АД",
    defaultLiveUrl: "https://marticasha-lgtm.github.io/pizza-lab-apply/",
    futureHrUrl: "https://marticasha-lgtm.github.io/pizza-lab-apply/karieri/"
  },

  perks: [
    { icon: "pizza", title: "Безплатна консумация", desc: "Безплатна храна на смяна и атрактивни отстъпки за екипа." },
    { icon: "clock", title: "График 4, 6 или 8 часа", desc: "Гъвкаво работно време — съчетава се с учене." },
    { icon: "learn", title: "Платено фирмено обучение", desc: "Не е нужен опит — учиш всичко на място с ментор." },
    { icon: "trend", title: "Бонуси и израстване", desc: "Възнаграждение по резултати и развитие в екипа." }
  ],

  positions: [
    { id: "insider", label: "Инсайдър (пицар / каса)", sub: "Приготвяне на пици, обслужване и работа в екип" },
    { id: "manager", label: "Отговорник / Управител", sub: "За кандидати с опит в управление на екип или смяна" }
  ],

  // Динамично зареждане на активните и предстоящи обекти (в продукция идва от MasterHub през сървърен мост)
  getCities() {
    if (window.PL_ROUTING && typeof window.PL_ROUTING.getPublicCitiesFromMasterHub === "function") {
      return window.PL_ROUTING.getPublicCitiesFromMasterHub();
    }
    return [];
  },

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
  ],

  // Преобразуване към точния формат на HR модула (candidates в hr.php / api.php)
  toHrCandidatePayload(form, variantKey) {
    const primarySite = form.anyStore || !form.stores.length
      ? (form.city ? "Всеки обект (" + form.city + ")" : "")
      : form.stores[0];
    const pos = (this.positions.find(x => x.id === form.position) || this.positions[0]).label;
    const wl = (this.workloads.find(x => x.id === form.workload) || {}).label || form.workload;
    const sh = (this.shifts.find(x => x.id === form.shift) || {}).label || form.shift;
    const ex = (this.experiences.find(x => x.id === form.experience) || {}).label || form.experience;
    const st = form.startWhen === "date" && form.startDate
      ? "от " + form.startDate
      : ((this.startOptions.find(x => x.id === form.startWhen) || {}).label || form.startWhen);
    const src = (this.hearAbout.find(x => x.id === form.source) || {}).label || "Универсален QR";

    const noteParts = [
      "Позиция: " + pos,
      "Договор: " + wl,
      "Смяна: " + sh,
      "Старт: " + st,
      "Опит: " + ex
    ];
    if (form.stores.length > 1) noteParts.push("Други обекти: " + form.stores.slice(1).join(", "));
    if (form.experienceNote) noteParts.push("Детайли: " + form.experienceNote.trim());
    if (form.referral) noteParts.push("Препоръка: " + form.referral.trim());

    return {
      name: form.name.trim(),
      phone: form.phone.trim(),
      age: form.age ? Number(form.age) : null,
      email: form.email.trim() || "",
      city: form.city,
      site: primarySite,
      preferredSites: form.anyStore ? [] : form.stores.slice(),
      anyStoreInCity: !!form.anyStore,
      source: "QR · " + src,
      status: "За интервю",
      qrApplication: {
        position: form.position || "insider",
        positionLabel: pos,
        workload: form.workload,
        workloadLabel: wl,
        shift: form.shift,
        shiftLabel: sh,
        startWhen: form.startWhen,
        startDate: form.startWhen === "date" ? form.startDate : "",
        startLabel: st,
        experience: form.experience,
        experienceLabel: ex,
        experienceNote: form.experienceNote.trim(),
        referral: form.referral.trim(),
        hearAbout: form.source || "qr",
        hasPhoto: !!form.photoMeta,
        photoName: form.photoMeta ? form.photoMeta.name : "",
        hasCv: !!form.cvMeta,
        cvName: form.cvMeta ? form.cvMeta.name : "",
        gdprAccepted: !!form.gdpr,
        under18: form.age ? Number(form.age) < 18 : false,
        designVariant: variantKey
      },
      notes: noteParts.join(" | "),
      createdAt: new Date().toISOString()
    };
  }
};
