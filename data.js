// Pizza Lab — Данни за обекти, опции и структура за бъдещо вграждане в HR (hr.php / api.php)
window.PL_APPLY_DATA = {
  brand: {
    name: "Pizza Lab",
    company: "„Фили Вайб“ АД",
    defaultLiveUrl: "https://marticasha-lgtm.github.io/pizza-lab-apply/",
    futureHrUrl: "https://pl-masterhub.eu/apply"
  },

  perks: [
    { icon: "flame", title: "Платено обучение", desc: "Не ти трябва опит — учиш всичко на място с ментор." },
    { icon: "clock", title: "График 4, 6 или 8 ч.", desc: "Удобно за студенти, ученици и работещи." },
    { icon: "pizza", title: "Безплатна пица на смяна", desc: "Плюс 50% отстъпка в работен и 25% в почивен ден." },
    { icon: "trend", title: "Бонуси и развитие", desc: "Инсайдър → Старши → ОТЗ → Зам. управител → Управител." }
  ],

  cities: [
    {
      name: "София",
      stores: [
        { id: "Lab01-Мол София", label: "Мол София", addr: "бул. Ал. Стамболийски 101" },
        { id: "Lab02-Дъ Мол", label: "The Mall", addr: "бул. Цариградско шосе 115з" },
        { id: "Lab03-Ринг Мол", label: "Ринг Мол", addr: "Околовръстен път 214" },
        { id: "Lab05-Графа", label: "Графа", addr: "ул. Граф Игнатиев" },
        { id: "Lab06-Мол България", label: "Мол България", addr: "бул. България 69" },
        { id: "Lab11-Парадайс", label: "Парадайс Център", addr: "бул. Черни връх 100" },
        { id: "Lab12-Бизнес Парк", label: "Бизнес Парк", addr: "ж.к. Младост 4" },
        { id: "Lab13-Парк Център", label: "Парк Център", addr: "бул. Арсеналски 2" },
        { id: "Lab14-Кауфланд Бъкстон", label: "Кауфланд Бъкстон", addr: "ул. Тодор Каблешков 3" },
        { id: "Lab15-Кауфланд Люлин 3", label: "Кауфланд Люлин 3", addr: "бул. Царица Йоанна 97" },
        { id: "Lab16-Студентски Град", label: "Студентски град", addr: "Студентски град" },
        { id: "Lab17-Централни Хали", label: "Централни хали", addr: "бул. Мария Луиза 25" },
        { id: "Lab18-Уест Мол", label: "Уест Мол", addr: "бул. Царица Йоанна 15" },
        { id: "Lab21-Кауфланд Изгрев", label: "Кауфланд Изгрев", addr: "ул. Д-р Любен Русев 2" },
        { id: "Lab23-Витошка", label: "Витошка", addr: "бул. Витоша 14" },
        { id: "Lab24-Холидей Парк", label: "Холидей Парк", addr: "бул. Никола Мушанов 149" },
        { id: "Lab25-Хаджи Димитър", label: "Хаджи Димитър", addr: "ж.к. Хаджи Димитър" },
        { id: "Lab26-Овча купел", label: "Овча купел", addr: "ул. Любляна 46" }
      ]
    },
    {
      name: "Пловдив",
      stores: [
        { id: "Lab04-Пловдив 1", label: "Център Пловдив", addr: "Център, Пловдив" },
        { id: "Lab07-Мол Пловдив", label: "Мол Пловдив", addr: "ул. Перущица 8" },
        { id: "Lab08-Пловдив Плаза Мол", label: "Пловдив Плаза Мол", addr: "Пловдив Плаза" },
        { id: "Lab20-Еко Царацово", label: "Еко Царацово", addr: "Еко Царацово" }
      ]
    },
    {
      name: "Варна",
      stores: [
        { id: "Lab09-Делта Планет Варна", label: "Делта Планет Мол", addr: "бул. Сливница 185" },
        { id: "Lab10-Гранд Мол Варна", label: "Гранд Мол Варна", addr: "ул. Акад. А. Сахаров 2" }
      ]
    },
    {
      name: "Бургас",
      stores: [
        { id: "Lab19-Мол Галерия Бургас", label: "Мол Галерия Бургас", addr: "ул. Янко Комитов 6" }
      ]
    },
    {
      name: "Стара Загора",
      stores: [
        { id: "Lab22-Галерия Стара Загора", label: "Мол Галерия", addr: "бул. Патриарх Евтимий 30" }
      ]
    }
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
  ],

  // Преобразуване към формата на HR модула (candidates в hr.php / api.php)
  toHrCandidatePayload(form, variantKey) {
    const primarySite = form.anyStore || !form.stores.length
      ? (form.city ? "Всеки обект (" + form.city + ")" : "")
      : form.stores[0];
    const wl = (this.workloads.find(x => x.id === form.workload) || {}).label || form.workload;
    const sh = (this.shifts.find(x => x.id === form.shift) || {}).label || form.shift;
    const ex = (this.experiences.find(x => x.id === form.experience) || {}).label || form.experience;
    const st = form.startWhen === "date" && form.startDate
      ? "от " + form.startDate
      : ((this.startOptions.find(x => x.id === form.startWhen) || {}).label || form.startWhen);
    const src = (this.hearAbout.find(x => x.id === form.source) || {}).label || "Универсален QR";

    const noteParts = [
      "Договор: " + wl,
      "Смяна: " + sh,
      "Старт: " + st,
      "Опит: " + ex
    ];
    if (form.stores.length > 1) noteParts.push("Други обекти: " + form.stores.slice(1).join(", "));
    if (form.experienceNote) noteParts.push("Детайли: " + form.experienceNote.trim());
    if (form.referral) noteParts.push("Препоръка: " + form.referral.trim());

    return {
      // Основни полета, съвместими с hr.php -> candidates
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
      // Разширени полета от QR формата
      qrApplication: {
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
