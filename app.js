'use strict';
(() => {
  const KEY = 'smena.v1';
  const APP_VERSION = '34'; // увеличивать при каждом обновлении (и VERSION в sw.js)
  const $ = (s, r = document) => r.querySelector(s);

  const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const MONTHS_DAT = ['январю', 'февралю', 'марту', 'апрелю', 'маю', 'июню', 'июлю', 'августу', 'сентябрю', 'октябрю', 'ноябрю', 'декабрю'];
  const MONTHS_PREP = ['январе', 'феврале', 'марте', 'апреле', 'мае', 'июне', 'июле', 'августе', 'сентябре', 'октябре', 'ноябре', 'декабре'];
  const MONTHS_SHORT = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];
  const WD_SHORT = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];
  const WD_FULL = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
  // Праздничные дни Республики Казахстан (Закон «О праздниках в РК»), без переносов выходных
  const HOLIDAYS = {
    '01-01': 'Новый год', '01-02': 'Новый год', '01-07': 'Православное Рождество',
    '03-08': 'Международный женский день', '03-21': 'Наурыз мейрамы', '03-22': 'Наурыз мейрамы', '03-23': 'Наурыз мейрамы',
    '05-01': 'Праздник единства народа Казахстана', '05-07': 'День защитника Отечества', '05-09': 'День Победы',
    '07-06': 'День столицы', '08-30': 'День Конституции', '10-25': 'День Республики', '12-16': 'День Независимости',
  };
  // Курбан айт — дата меняется каждый год (первый день — выходной)
  const HOLIDAYS_DATED = { '2026-05-27': 'Курбан айт' };
  const MZP = 85000; // минимальная зарплата РК, 2026
  // Палитра типов смен: фиолетовый и сочетающиеся с ним оттенки
  const COLORS = ['#8b7bff', '#9db4ff', '#f29bc0', '#c9c0ff', '#d58cf0', '#6e8bff', '#b79cd9', '#8e8a9e'];
  const COLOR_NAMES = { '#8b7bff': 'фиолетовый', '#9db4ff': 'голубой', '#f29bc0': 'розовый', '#c9c0ff': 'лавандовый', '#d58cf0': 'сиреневый', '#6e8bff': 'синий', '#b79cd9': 'лиловый', '#8e8a9e': 'серый' };
  const OLD_COLORS = { '#3fbf9f': '#8b7bff', '#5aa2f0': '#6e8bff', '#8f7cf0': '#b79cd9', '#e9a23b': '#9db4ff', '#e46a6a': '#f29bc0', '#d97ac0': '#d58cf0', '#7fb85a': '#c9c0ff', '#9aa5b4': '#8e8a9e' };

  const uid = () => Math.random().toString(36).slice(2, 9);
  const pad = n => String(n).padStart(2, '0');
  const keyOf = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
  const keyOfDate = dt => keyOf(dt.getFullYear(), dt.getMonth(), dt.getDate());
  const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const now0 = () => new Date();
  const todayKey = () => keyOfDate(new Date());
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.').replace(/\s/g, '')); return Number.isFinite(n) ? n : 0; };
  const nf2 = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
  const nf0 = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
  const fmtH = n => nf2.format(n);
  const fmtMoney = n => (Math.round(n) < 0 ? '−' : '') + nf0.format(Math.abs(Math.round(n))) + ' ₸';
  const fmtK = n => n >= 1000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace('.', ',').replace(/,0$/, '') + 'к' : String(Math.round(n));
  const plural = (n, f) => { const a = Math.abs(n) % 100, b = a % 10; return f[a > 10 && a < 20 ? 2 : b === 1 ? 0 : b >= 2 && b <= 4 ? 1 : 2]; };
  // Время смены «ЧЧ:ММ»: длительность и ночные часы (22:00–06:00)
  const mins = v => { const m = /^(\d{1,2}):(\d{2})$/.exec(v || ''); return m ? +m[1] * 60 + +m[2] : null; };
  const hm = m => `${pad(Math.floor(((m % 1440) + 1440) % 1440 / 60))}:${pad(((m % 60) + 60) % 60)}`;
  const fmtNum = n => String(Math.round(n * 100) / 100).replace('.', ',');
  const fmtDur = h => { const t = Math.round(h * 60), H = Math.floor(t / 60), M = t % 60; return H && M ? `${H}\u00a0ч ${M}\u00a0мин` : H ? `${H}\u00a0ч` : `${M}\u00a0мин`; };
  const range = (a, b) => `${a}\u2060–\u2060${b}`;
  const USER_BREAKS = [['10:30', '10:40'], ['13:00', '13:40'], ['16:50', '17:00']];

  // Смена по времени: длительность, перерывы без оплаты и оплачиваемые ночные часы (22:00–06:00)
  const spanCache = new Map();
  function calcSpan(start, end, breaks) {
    const key = `${start}|${end}|${JSON.stringify(breaks || [])}`;
    if (spanCache.has(key)) return spanCache.get(key);
    const a = mins(start), b = mins(end);
    let res = null;
    if (a != null && b != null) {
      const len = ((b - a + 1440) % 1440) || 1440;
      const brs = (breaks || []).map(x => [mins(x[0]), mins(x[1])]).filter(x => x[0] != null && x[1] != null && x[0] !== x[1]);
      let brk = 0, night = 0;
      for (let i = 0; i < len; i++) {
        const m = (a + i) % 1440;
        if (brs.some(([s, e]) => s < e ? m >= s && m < e : m >= s || m < e)) brk++;
        else if (m >= 1320 || m < 360) night++;
      }
      res = { length: len / 60, brk: brk / 60, night: night / 60 };
    }
    if (spanCache.size > 500) spanCache.clear();
    spanCache.set(key, res);
    return res;
  }
  // Итоговые параметры смены дня: тип + изменения этого дня
  function shiftOf(t, e) {
    e = e || {};
    const mode = e.m || (t.start && t.end ? 'time' : 'dur');
    if (mode === 'time') {
      const start = e.s ?? t.start ?? '08:00', end = e.e ?? t.end ?? '20:00';
      const breaks = e.br ?? t.breaks ?? [];
      const sp = calcSpan(start, end, breaks);
      if (sp) return { mode, start, end, breaks, ...sp };
    }
    const length = num(e.h ?? t.hours);
    return { mode: 'dur', length, brk: Math.min(num(e.b ?? t.brk), length), night: num(e.n ?? t.night) };
  }
  const typeRate = t => num(t.rate) > 0 ? num(t.rate) : num(S.settings.rate);
  const rateOf = (t, e) => e && e.r != null ? num(e.r) : typeRate(t);
  const timeOf = t => t.start && t.end ? range(t.start, t.end) : '';
  const holidayName = k => {
    const o = S.hol && S.hol[k];
    if (o === false) return null;
    return HOLIDAYS_DATED[k] || HOLIDAYS[k.slice(5)] || (o ? 'Праздничный день' : null);
  };

  /* ---------- Данные ---------- */
  function defaults() {
    return {
      v: 11,
      settings: {
        rate: 1170, nightPct: 0, holidayOn: true, holidayMult: 1.5,
        ratesNet: true, advancePct: 40, payFrom: 5, payTo: 10, opvPct: 10, vosmsPct: 2, ipnPct: 10, deduction: 129750, showNet: true,
        cell: 'hours', theme: 'system', sound: true, haptics: true,
        bonuses: [{ id: uid(), name: 'Надбавка за сменный график', kind: 'pct', value: 10 }, { id: uid(), name: 'Доплата за стаж', kind: 'pct', value: 10, from: '2027-02-13' }],
      },
      types: [
        { id: 's', code: 'С', name: 'Смена', start: '08:00', end: '20:00', leave: '19:55', prep: 10, breaks: USER_BREAKS, hours: 12, brk: 1, night: 0, color: '#8b7bff', work: true },
        { id: 'o', code: 'ОТ', name: 'Отпуск', hours: 0, night: 0, color: '#9db4ff', work: false },
        { id: 'b', code: 'Б', name: 'Больничный', hours: 0, night: 0, color: '#f29bc0', work: false },
      ],
      hol: {},
      wd: {},
      days: {},
    };
  }
  function seed() {
    // График со скриншота: смены 2/2 с 13 ноября 2026
    const s = defaults();
    const d = new Date(2026, 10, 13), end = new Date(2026, 11, 4);
    for (let i = 0; d <= end; i++, d.setDate(d.getDate() + 1)) if (i % 4 < 2) s.days[keyOfDate(d)] = { t: 's' };
    return s;
  }
  function normalize(d) {
    const base = defaults();
    if (!d || typeof d !== 'object') throw new Error('bad');
    const settings = { ...base.settings, ...(d.settings || {}) };
    if (!d.v || d.v < 2) { // переход с первой версии (российские настройки)
      if (num(settings.holidayMult) === 2) settings.holidayMult = 1.5;
      delete settings.taxPct;
    }
    let types = Array.isArray(d.types) && d.types.length ? d.types : base.types;
    if (!d.v || d.v < 3) { // 12-часовая смена, 11 ч оплачивается, ставка 1170 ₸
      if (num(settings.rate) === 585) settings.rate = 1170;
      types = types.map(t => {
        if (t.id === 's' && t.name === 'Сутки' && num(t.hours) === 22) return { ...t, name: 'Смена', hours: 12, brk: 1, night: 0 };
        if ((t.id === 'd' || t.id === 'n') && t.brk == null && num(t.hours) === 12) return { ...t, brk: 1 };
        return t;
      });
    }
    if (!d.v || d.v < 4) { // время смены: дневная 08:00–20:00
      const times = { s: ['08:00', '20:00'], d: ['08:00', '20:00'], n: ['20:00', '08:00'] };
      types = types.map(t => times[t.id] && !t.start && num(t.hours) === 12 ? { ...t, start: times[t.id][0], end: times[t.id][1] } : t);
    }
    if (!d.v || d.v < 5) { // название надбавки
      settings.bonuses = (settings.bonuses || []).map(b => b.name === 'Надбавка' ? { ...b, name: 'Надбавка за сменный график' } : b);
    }
    const days = d.days && typeof d.days === 'object' ? d.days : {};
    if (!d.v || d.v < 6) { // перерывы по времени, список доплат
      types = types.map(t => {
        if (!t.start || !t.end || Array.isArray(t.breaks)) return t;
        let breaks = [];
        if (t.id === 's' && t.start === '08:00' && t.end === '20:00' && num(t.brk) === 1) breaks = USER_BREAKS;
        else if (num(t.brk) > 0) {
          const a = mins(t.start), len = ((mins(t.end) - a + 1440) % 1440) || 1440;
          const s0 = a + Math.round((len / 2) / 30) * 30;
          breaks = [[hm(s0), hm(s0 + Math.round(num(t.brk) * 60))]];
        }
        const sp = calcSpan(t.start, t.end, breaks);
        return { ...t, breaks, ...(sp ? { hours: sp.length, brk: sp.brk, night: sp.night } : {}) };
      });
      for (const e of Object.values(days)) {
        if (!e || typeof e !== 'object') continue;
        if (num(e.x)) e.xs = [...(e.xs || []), { n: 'Доплата', a: num(e.x) }];
        delete e.x;
        const t = types.find(x => x.id === e.t);
        if ((e.h != null || e.b != null || e.n != null) && t && t.start && t.end) e.m = 'dur';
      }
    }
    if (!d.v || d.v < 7) { // убираем встроенные «День» и «Ночь»: остаётся одна универсальная «Смена»
      const main = types.find(t => t.id === 's');
      const gone = types.filter(t => main && ((t.id === 'd' && t.name === 'День') || (t.id === 'n' && t.name === 'Ночь')));
      for (const g of gone) {
        for (const e of Object.values(days)) {
          if (!e || e.t !== g.id) continue;
          e.t = 's'; // отметка остаётся сменой, время и перерывы прежнего типа сохраняются как изменения дня
          if (!e.m && g.start && g.end) {
            if (e.s == null && g.start !== main.start) e.s = g.start;
            if (e.e == null && g.end !== main.end) e.e = g.end;
            if (e.br == null && JSON.stringify(g.breaks || []) !== JSON.stringify(main.breaks || [])) e.br = g.breaks || [];
          }
          if (num(g.rate) > 0 && e.r == null && num(g.rate) !== num(main.rate)) e.r = num(g.rate);
        }
      }
      types = types.filter(t => !gone.includes(t));
      if (settings.fillWork && !types.some(t => t.id === settings.fillWork)) delete settings.fillWork;
    }
    if (!d.v || d.v < 8) { // новая палитра: прежние цвета типов — в фиолетовые оттенки
      types = types.map(t => OLD_COLORS[String(t.color).toLowerCase()] ? { ...t, color: OLD_COLORS[String(t.color).toLowerCase()] } : t);
    }
    if (!d.v || d.v < 9) { // доплата за стаж +10% с 13 февраля 2027
      if (!(settings.bonuses || []).some(b => /стаж/i.test(b.name || ''))) {
        settings.bonuses = [...(settings.bonuses || []), { id: uid(), name: 'Доплата за стаж', kind: 'pct', value: 10, from: '2027-02-13' }];
      }
    }
    let wd = d.wd && typeof d.wd === 'object' ? d.wd : {};
    if (!d.v || d.v < 10) { // выводы аванса в декабре 2026
      if (!Object.keys(wd).length) wd = { '2026-12-09': true, '2026-12-17': true, '2026-12-25': true, '2026-12-29': true };
      delete settings.advanceOn;
    }
    if (!d.v || d.v < 11) { // ухожу с поста в 19:55, 10 минут на сборы до газели
      types = types.map(t => t.id === 's' && t.end === '20:00' && !t.leave ? { ...t, leave: '19:55', prep: 10 } : t);
    }
    return {
      v: 11,
      settings,
      hol: d.hol && typeof d.hol === 'object' ? d.hol : {},
      wd,
      types,
      days,
    };
  }
  /* Хранение: основная запись + запасная копия «на вчера».
     Если основная запись повреждена, она откладывается отдельно, а данные берутся из запасной. */
  const KEY_PREV = KEY + '.prev', KEY_PREV_DAY = KEY + '.prevDay', KEY_BROKEN = KEY + '.broken';
  let loadNote = null;
  function fromPrev() {
    try { const raw = localStorage.getItem(KEY_PREV); if (raw) { const d = normalize(JSON.parse(raw)); loadNote = 'restored'; return d; } } catch (e) { /* нет копии */ }
    return null;
  }
  function load() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { loadNote = 'nostorage'; return seed(); }
    if (!raw) return seed();
    try { return normalize(JSON.parse(raw)); } catch (e) {
      try { localStorage.setItem(KEY_BROKEN, raw); } catch (_) { /* места нет */ }
      const prev = fromPrev();
      if (prev) return prev;
      loadNote = 'broken';
      return normalize({});
    }
  }
  let saveWarned = false;
  function save() {
    try {
      // первая запись за день: сохранённое состояние становится запасной копией
      const day = keyOfDate(new Date());
      if (localStorage.getItem(KEY_PREV_DAY) !== day) {
        const cur = localStorage.getItem(KEY);
        if (cur) { localStorage.setItem(KEY_PREV, cur); localStorage.setItem(KEY_PREV_DAY, day); }
      }
      localStorage.setItem(KEY, JSON.stringify(S));
      saveWarned = false;
    } catch (e) {
      if (!saveWarned) { saveWarned = true; setTimeout(() => toast('Не получилось сохранить на телефоне. Сделайте копию в настройках'), 0); }
    }
  }

  let S = load();
  if (loadNote === 'restored') { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* места нет */ } }
  const now = new Date();
  const view = { y: now.getFullYear(), m: now.getMonth() };
  let paint = null;          // id типа, 'erase' или null
  const undoStack = [];

  const typeById = id => S.types.find(t => t.id === id);
  const workTypes = () => S.types.filter(t => t.work);

  // «Отменить» возвращает отметки, виды смен и отметки праздников
  function pushUndo() {
    undoStack.push(JSON.stringify({ days: S.days, types: S.types, hol: S.hol, wd: S.wd }));
    if (undoStack.length > 60) undoStack.shift();
    $('#undo-btn').hidden = false;
  }
  function undo() {
    if (!undoStack.length) return;
    Sound.undo();
    const snap = JSON.parse(undoStack.pop());
    if (snap && snap.days) { S.days = snap.days; S.types = snap.types || S.types; S.hol = snap.hol || {}; S.wd = snap.wd || S.wd || {}; }
    else S.days = snap; // снимок старого формата
    if (paint && paint !== 'erase' && !typeById(paint)) paint = null;
    save(); render();
    $('#undo-btn').hidden = !undoStack.length;
  }

  /* ---------- Расчёт ---------- */
  // Надбавка действует с даты «from» и по дату «to» (обе необязательные)
  const bonusOn = (b, k) => (!b.from || k >= b.from) && (!b.to || k <= b.to);
  const bonusInMonth = (b, y, m) => {
    const first = keyOf(y, m, 1), last = keyOf(y, m, new Date(y, m + 1, 0).getDate());
    return (!b.from || b.from <= last) && (!b.to || b.to >= first);
  };
  const pctSum = k => S.settings.bonuses.filter(b => b.kind === 'pct' && bonusOn(b, k)).reduce((a, b) => a + num(b.value), 0);
  const fmtDayShort = k => { const d = parseKey(k); return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]}${d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''}`; };
  const bonusPeriod = b => b.from && b.to ? `с ${fmtDayShort(b.from)} по ${fmtDayShort(b.to)}` : b.from ? `с ${fmtDayShort(b.from)}` : b.to ? `по ${fmtDayShort(b.to)}` : '';

  function dayCalc(key, e) {
    const t = e && typeById(e.t);
    if (!t) return null;
    const st = S.settings;
    const work = !!t.work;
    const sh = work ? shiftOf(t, e) : null;
    const length = sh ? sh.length : 0;               // длительность смены
    const brk = sh ? sh.brk : 0;                     // перерывы без оплаты
    const hours = Math.max(0, length - brk);         // оплачиваемые часы
    const night = sh ? Math.min(sh.night, hours) : 0;
    const rate = rateOf(t, e);
    const base = hours * rate;
    const nightPay = night * rate * num(st.nightPct) / 100;
    const hol = work && st.holidayOn && holidayName(key) ? base * (num(st.holidayMult) - 1) : 0;
    const extra = num(e.x) + (Array.isArray(e.xs) ? e.xs.reduce((a, x) => a + num(x.a), 0) : 0);
    const bonus = base * pctSum(key) / 100;
    return { t, sh, rate, length, brk, hours, night, base, nightPay, hol, extra, bonus, total: base + nightPay + hol + extra + bonus };
  }

  /* Авансы. За каждую смену — advancePct% от оплаты по ставке (часы × ставка, без надбавок и прочего).
     Он становится доступен на следующий день в 22:00–22:05. В день вывода (после 22:05) забирается
     всё, что накопилось с прошлого вывода, — по сменам того же месяца. Остальное приходит с зарплатой. */
  // Зарплата за месяц приходит в следующем месяце, с payFrom по payTo число
  function payRange() {
    const a = Math.min(31, Math.max(1, Math.round(num(S.settings.payFrom) || 5)));
    const b = Math.min(31, Math.max(a, Math.round(num(S.settings.payTo) || a)));
    return [a, b];
  }
  const isPayDay = dt => { const [a, b] = payRange(), d = dt.getDate(); return d >= a && d <= b; };
  const payText = (y, m) => { // когда придёт зарплата за месяц m: «5–10 января»
    const [a, b] = payRange(), d = new Date(y, m + 1, 1);
    return `${a === b ? a : `${a}–${b}`} ${MONTHS_GEN[d.getMonth()]}${d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''}`;
  };
  const nextDayKey = k => { const d = parseKey(k); d.setDate(d.getDate() + 1); return keyOfDate(d); };
  const advOf = (k, e) => { const c = dayCalc(k, e); return c && c.t.work ? c.base * num(S.settings.advancePct) / 100 : 0; };
  function advancePlan(extraWd) {
    const wds = Object.keys(S.wd || {}).filter(k => S.wd[k]);
    if (extraWd && !wds.includes(extraWd)) wds.push(extraWd);
    wds.sort();
    const shifts = Object.keys(S.days).sort().map(k => ({ k, a: advOf(k, S.days[k]) })).filter(x => x.a > 0);
    const byShift = {}, byWd = {};
    for (const w of wds) {
      const month = w.slice(0, 8), list = [];
      let sum = 0;
      for (const x of shifts) {
        if (byShift[x.k] || !x.k.startsWith(month) || nextDayKey(x.k) > w) continue;
        byShift[x.k] = w; list.push(x.k); sum += x.a;
      }
      byWd[w] = { amount: sum, shifts: list };
    }
    return { byShift, byWd };
  }

  function monthCalc(y, m, uptoKey) {
    const prefix = `${y}-${pad(m + 1)}-`;
    const r = { hours: 0, night: 0, shifts: 0, base: 0, nightPay: 0, hol: 0, holHours: 0, extra: 0, byType: {}, bBase: {} };
    for (const [k, e] of Object.entries(S.days)) {
      if (!k.startsWith(prefix) || (uptoKey && k > uptoKey)) continue;
      const c = dayCalc(k, e);
      if (!c) continue;
      r.byType[c.t.id] = (r.byType[c.t.id] || 0) + 1;
      if (c.t.work) r.shifts++;
      r.hours += c.hours; r.night += c.night; r.base += c.base; r.nightPay += c.nightPay;
      r.hol += c.hol; if (c.hol) r.holHours += c.hours; r.extra += c.extra;
      for (const b of S.settings.bonuses) if (b.kind === 'pct' && bonusOn(b, k)) r.bBase[b.id] = (r.bBase[b.id] || 0) + c.base;
    }
    r.bonuses = S.settings.bonuses.map(b => ({
      ...b, value: num(b.value),
      amount: b.kind === 'pct' ? (r.bBase[b.id] || 0) * num(b.value) / 100 : (r.shifts > 0 && bonusInMonth(b, y, m) ? num(b.value) : 0),
    }));
    r.bonusTotal = r.bonuses.reduce((a, b) => a + b.amount, 0);
    r.gross = r.base + r.nightPay + r.hol + r.extra + r.bonusTotal;
    // Удержания с работника в РК: ОПВ (база до 50 МЗП), ВОСМС (база до 20 МЗП), ИПН после вычетов
    const st = S.settings;
    r.netMode = !!st.ratesNet;
    // Выводы аванса в этом месяце и остаток к зарплате
    if (num(st.advancePct) > 0 && !uptoKey) {
      const plan = advancePlan();
      r.withdrawals = Object.entries(plan.byWd).filter(([w, v]) => w.startsWith(prefix) && v.amount > 0).map(([w, v]) => ({ date: w, ...v }));
      r.advance = r.withdrawals.reduce((a, x) => a + x.amount, 0);
    } else { r.withdrawals = []; r.advance = 0; }
    if (r.netMode) { // ставка уже «на руки» — ничего не вычитаем
      r.opv = r.vosms = r.ipn = r.ipnBase = r.tax = 0;
      r.net = r.gross;
      r.payout = r.net - r.advance;
      return r;
    }
    r.opv = Math.min(r.gross, 50 * MZP) * num(st.opvPct) / 100;
    r.vosms = Math.min(r.gross, 20 * MZP) * num(st.vosmsPct) / 100;
    r.ipnBase = Math.max(0, r.gross - r.opv - r.vosms - num(st.deduction));
    r.ipn = r.ipnBase * num(st.ipnPct) / 100;
    r.tax = r.opv + r.vosms + r.ipn;
    r.net = r.gross - r.tax;
    r.payout = r.net - r.advance;
    return r;
  }

  /* ---------- Отрисовка ---------- */
  const grid = $('#grid');

  /* ---------- Движение ---------- */
  const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const popKeys = new Map(); // дни, которые только что отметили: ключ → задержка анимации
  const shown = {};          // последние показанные числа для плавного досчёта
  function countTo(el, key, to, fmt) {
    if (!el) return;
    const from = shown[key] ?? 0;
    shown[key] = to;
    if (from === to || reduced()) { el.textContent = fmt(to, true); return; }
    const t0 = performance.now(), dur = 700;
    el.textContent = fmt(from, false);
    const step = now => {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(from + (to - from) * e, p === 1);
      if (p < 1 && el.isConnected && shown[key] === to) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  /* ---------- Вибрация ---------- */
  // iOS 18+: нажатие системного переключателя (input switch) даёт лёгкий тактильный отклик.
  // Скрытый переключатель создаётся и «нажимается» в момент действия. Android — vibrate().
  const Haptic = (() => {
    const enabled = () => S.settings.haptics !== false;
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    function pulse() {
      try {
        if (!ios && navigator.vibrate) { navigator.vibrate(12); return; }
        const label = document.createElement('label');
        label.setAttribute('aria-hidden', 'true');
        label.style.display = 'none';
        const input = document.createElement('input');
        input.type = 'checkbox'; input.setAttribute('switch', ''); input.tabIndex = -1;
        label.appendChild(input);
        document.head.appendChild(label);
        label.click();
        label.remove();
      } catch (e) { /* вибрация не обязательна */ }
    }
    return {
      tap: () => { if (enabled()) pulse(); },
      double: () => { if (enabled()) { pulse(); setTimeout(pulse, 120); } },
    };
  })();

  /* ---------- Звуки ---------- */
  // Синтезируются на лету (Web Audio), файлов нет. На iOS 17+ — «фоновые»:
  // молчат в беззвучном режиме и не прерывают музыку.
  const Sound = (() => {
    let ctx = null, master = null;
    const enabled = () => S.settings.sound !== false;
    function init() {
      if (ctx) return ctx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { /* нет API */ }
      try {
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = 0.55;
        const comp = ctx.createDynamicsCompressor();
        master.connect(comp); comp.connect(ctx.destination);
      } catch (e) { ctx = null; }
      return ctx;
    }
    function tone(freq, { t = 0, dur = 0.1, type = 'sine', gain = 0.08, attack = 0.005, glide = 0 } = {}) {
      const c = init(); if (!c) return;
      if (c.state !== 'running') c.resume();
      const at = c.currentTime + 0.005 + t;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, at);
      if (glide) o.frequency.exponentialRampToValueAtTime(freq * glide, at + dur);
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(gain, at + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      o.connect(g); g.connect(master);
      o.start(at); o.stop(at + dur + 0.03);
    }
    function whoosh(up) {
      const c = init(); if (!c) return;
      if (c.state !== 'running') c.resume();
      const dur = 0.24, at = c.currentTime + 0.005;
      const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource(); src.buffer = buf;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
      f.frequency.setValueAtTime(up ? 700 : 2400, at);
      f.frequency.exponentialRampToValueAtTime(up ? 2400 : 700, at + dur);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(0.035, at + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      src.connect(f); f.connect(g); g.connect(master);
      src.start(at); src.stop(at + dur);
    }
    // ноты пентатоники: при проведении пальцем по дням звук поднимается
    const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];
    const play = (fn, h) => (...a) => { if (enabled()) try { fn(...a); } catch (e) { /* звук не обязателен */ } if (h) Haptic[h](); };
    return {
      tap: play(i => { const f = NOTES[Math.min(i, NOTES.length - 1)]; tone(f, { dur: 0.14, gain: 0.07 }); tone(f * 2, { dur: 0.05, gain: 0.015, type: 'triangle' }); }, 'tap'),
      erase: play(() => tone(392, { dur: 0.13, gain: 0.06, glide: 0.6 }), 'tap'),
      done: play(() => { tone(659.25, { dur: 0.16, gain: 0.07 }); tone(987.77, { t: 0.09, dur: 0.26, gain: 0.07 }); }, 'double'),
      cascade: play(n => { const k = Math.min(n, 7); for (let i = 0; i < k; i++) tone(NOTES[i], { t: i * 0.05, dur: 0.16, gain: 0.045 }); }),
      select: play(() => tone(740, { dur: 0.06, gain: 0.04, type: 'triangle' }), 'tap'),
      toggle: play(on => tone(on ? 1175 : 880, { dur: 0.05, gain: 0.045, type: 'triangle' })),
      swipe: play(dir => whoosh(dir > 0), 'tap'),
      undo: play(() => tone(880, { dur: 0.12, gain: 0.05, glide: 0.5 }), 'tap'),
      info: play(() => tone(440, { dur: 0.18, gain: 0.05 }), 'double'),
      unlock: () => { if (enabled()) { const c = init(); if (c && c.state !== 'running') c.resume(); } },
    };
  })();

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  // Кнопка превращается в галочку, потом действие продолжается
  async function doneBtn(btn, quiet) {
    if (!quiet) Sound.done();
    if (!btn || reduced()) return;
    btn.style.width = `${btn.offsetWidth}px`;
    btn.classList.add('done');
    btn.innerHTML = '<svg class="check" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    btn.disabled = true;
    await sleep(420);
  }
  // Стёртый день «схлопывается»: поверх клетки на миг остаётся её цвет и сжимается
  function ghostCell(cell) {
    if (!cell || reduced()) return;
    const r = cell.getBoundingClientRect();
    const g = document.createElement('div');
    g.className = 'cell-ghost';
    g.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;background:${getComputedStyle(cell).backgroundColor}`;
    document.body.appendChild(g);
    g.addEventListener('animationend', () => g.remove());
    setTimeout(() => g.remove(), 800);
  }
  // Перезапуск CSS-анимации класса без принудительного пересчёта вёрстки: снять класс и вернуть в следующем кадре
  const restart = (el, cls) => {
    if (!el || reduced()) return;
    el.classList.remove(cls);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add(cls)));
  };
  // Анимации через Web Animations API: стартуют сразу, идут на видеокарте, вёрстку не дёргают
  const EASE = 'cubic-bezier(.22, 1, .36, 1)';
  const KF = {
    rise: [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
    inNext: [{ opacity: 0, transform: 'translateX(36px)' }, { opacity: 1, transform: 'none' }],
    inPrev: [{ opacity: 0, transform: 'translateX(-36px)' }, { opacity: 1, transform: 'none' }],
    tickUp: [{ opacity: 0, transform: 'translateY(70%)', filter: 'blur(4px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }],
    tickDown: [{ opacity: 0, transform: 'translateY(-70%)', filter: 'blur(4px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }],
  };
  function play(el, kf, duration = 400, delay = 0) {
    if (!el || reduced() || !el.animate) return;
    el.getAnimations && el.getAnimations().forEach(a => { if (a.id === 'smena') a.cancel(); });
    const a = el.animate(KF[kf], { duration, delay, easing: EASE, fill: 'backwards' });
    a.id = 'smena';
  }

  function render() {
    renderHeader(); renderGrid(); renderChips(); renderSummary();
  }

  function renderHeader() {
    $('#month-name').textContent = MONTHS[view.m];
    $('#month-btn').setAttribute('aria-label', `${MONTHS[view.m]} ${view.y}. Выбрать месяц`);
    $('#month-year').textContent = view.y;
    const t = new Date();
    $('#today-btn').hidden = t.getFullYear() === view.y && t.getMonth() === view.m;
    renderNext();
  }

  // Ближайшая смена: «Сегодня смена · 08:00–20:00» или «Следующая смена — завтра»
  function renderNext() {
    const el = $('#next-shift');
    const now = new Date();
    if (now.getFullYear() !== view.y || now.getMonth() !== view.m) { el.hidden = true; return; }
    const nowMin = now.getHours() * 60 + now.getMinutes();
    for (let i = 0; i < 62; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      const k = keyOfDate(d), e = S.days[k], t = e && typeById(e.t);
      if (!t || !t.work) continue;
      const sh = shiftOf(t, e);
      const time = sh.mode === 'time' ? range(sh.start, sh.end) : `${fmtH(Math.max(0, sh.length - sh.brk))} ч`;
      let title, live = false, prepNow = false;
      // личное окончание: ухожу с поста раньше конца смены (оплата всё равно до конца) и собираюсь к газели
      let a = 0, lv = 0, goneAt = 0;
      if (i === 0 && sh.mode === 'time') {
        a = mins(sh.start);
        const b = mins(sh.end), over = b <= a;
        lv = t.leave ? mins(t.leave) : null;
        if (lv == null || over || lv <= a || lv > b) lv = b;
        goneAt = over ? b : Math.max(b, lv + Math.max(0, num(t.prep)));
        if (!over && nowMin >= goneAt) continue;       // смена закончилась и я уже уехал
        if (!over && nowMin >= lv) { prepNow = true; title = 'Пора переодеваться'; }
        else {
          live = nowMin >= a && (over || nowMin < lv);
          title = live ? `Идёт смена · до ${hm(over ? b : lv)}` : 'Сегодня смена';
        }
      } else if (i === 0) title = 'Сегодня смена';
      else if (i === 1) title = 'Завтра смена';
      else if (i === 2) title = 'Послезавтра смена';
      else title = `Смена ${WD_SHORT[(d.getDay() + 6) % 7]}, ${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`;
      let sub = time, pct = 0;
      if (live) {
        const end = lv !== mins(sh.end) ? lv : mins(sh.end);
        const len = ((end - a + 1440) % 1440) || 1440;
        const passed = (nowMin - a + 1440) % 1440, left = Math.max(0, len - passed);
        pct = Math.min(100, Math.round(passed / len * 100));
        sub = `осталось ${fmtDur(left / 60)} · смена ${range(sh.start, sh.end)}`;
      } else if (prepNow) {
        pct = 100;
        sub = `до газели ${fmtDur((goneAt - nowMin) / 60)} · в ${hm(goneAt)}`;
      }
      const ringOn = live || prepNow;
      if (i > 2) sub += ` · через ${i} ${plural(i, ['день', 'дня', 'дней'])}`;
      // идёт та же смена — только двигаем кольцо и текст, без перерисовки
      if (ringOn && el.dataset.k === k && el.querySelector('.ring')) {
        el.querySelector('.ring .val').style.strokeDasharray = `${pct} 100`;
        el.querySelector('.next-txt b').textContent = title;
        el.querySelector('.next-txt small').textContent = sub;
        el.hidden = false;
        return;
      }
      const mark = ringOn
        ? `<span class="ring" style="--c:${esc(t.color)}"><svg viewBox="0 0 36 36" aria-hidden="true"><circle class="trk" cx="18" cy="18" r="15"/><circle class="val" cx="18" cy="18" r="15" pathLength="100" style="stroke-dasharray:${pct} 100"/></svg><i></i></span>`
        : `<span class="pulse" style="--c:${esc(t.color)}"></span>`;
      el.innerHTML = `${mark}
        <span class="next-txt"><b>${title}</b><small>${sub}</small></span>
        <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>`;
      el.dataset.k = k;
      el.hidden = false;
      return;
    }
    el.hidden = true;
  }

  function renderGrid() {
    const { y, m } = view;
    const off = (new Date(y, m, 1).getDay() + 6) % 7;
    const dim = new Date(y, m + 1, 0).getDate();
    const cells = Math.ceil((off + dim) / 7) * 7;
    const tk = todayKey();
    let html = '';
    for (let i = 0; i < cells; i++) {
      const dt = new Date(y, m, 1 - off + i);
      const k = keyOfDate(dt);
      const e = S.days[k];
      const t = e && typeById(e.t);
      const hol = holidayName(k);
      const cls = ['cell'];
      if (dt.getMonth() !== m) cls.push('out');
      if (k === tk) cls.push('today');
      if (hol) cls.push('holiday'); else if (i % 7 >= 5) cls.push('weekend');
      const pay = isPayDay(dt);
      if (pay) { cls.push('pay'); const [pa, pb] = payRange(); if (dt.getDate() === pa || i % 7 === 0) cls.push('pay-start'); if (dt.getDate() === pb || i % 7 === 6) cls.push('pay-end'); }
      let inner = `<span class="num">${dt.getDate()}</span>`;
      let label = `${dt.getDate()} ${MONTHS_GEN[dt.getMonth()]}, ${WD_FULL[(dt.getDay() + 6) % 7].toLowerCase()}`;
      if (t) {
        cls.push('has');
        const c = dayCalc(k, e);
        let info = '';
        if (S.settings.cell === 'hours' && t.work) info = fmtH(c.hours) + 'ч';
        else if (S.settings.cell === 'money' && c.total > 0) info = fmtK(c.total);
        inner += `<span class="code">${esc(t.code)}</span><span class="info">${info}</span>`;
        label += `. ${t.name}${t.work ? `, ${fmtH(c.hours)} ч` : ''}${c.total ? `, ${fmtMoney(c.total)}` : ''}`;
      } else if (dt.getMonth() === m) label += '. Выходной';
      if (hol) label += `. Праздник: ${hol}`;
      if (pay) label += `. Период зарплаты за ${MONTHS[(dt.getMonth() + 11) % 12].toLowerCase()}`;
      if (k === tk) label += '. Сегодня';
      if (e && e.note) { inner += '<span class="dot" aria-hidden="true"></span>'; label += '. Есть заметка'; }
      if (S.wd && S.wd[k] && num(S.settings.advancePct) > 0) { inner += '<span class="wd" aria-hidden="true">₸</span>'; cls.push('has-wd'); label += '. Вывод аванса'; }
      let style = t ? `--c:${esc(t.color)};` : '';
      if (t && popKeys.has(k) && !reduced()) {
        const pk = popKeys.get(k), o = typeof pk === 'object' ? pk : { d: pk };
        cls.push('pop'); if (o.tap) cls.push('tap');
        style += `--d:${o.d || 0}ms;--ox:${o.x ?? 50}%;--oy:${o.y ?? 50}%;`;
      }
      html += `<button class="${cls.join(' ')}" data-k="${k}"${style ? ` style="${style}"` : ''}${k === tk ? ' aria-current="date"' : ''} aria-label="${esc(label)}">${inner}</button>`;
    }
    grid.innerHTML = html;
    grid.setAttribute('aria-label', `Календарь смен: ${MONTHS[m].toLowerCase()} ${y}`);
    popKeys.clear();
    grid.classList.toggle('painting', !!paint);
  }

  function swatch(t) {
    return `<span class="sw" style="--c:${esc(t.color)}" aria-hidden="true">${esc(t.code)}</span>`;
  }

  function renderChips() {
    const row = $('#paint-chips');
    const ids = [...S.types.map(t => t.id), 'erase'];
    if (row.children.length === ids.length && [...row.children].every((c, i) => c.dataset.paint === ids[i])) {
      [...row.children].forEach(c => { const on = c.dataset.paint === paint; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); });
    } else renderChipsFull();
    const t = typeById(paint);
    $('#paint-hint').textContent = paint === 'erase' ? 'Касайтесь дней, чтобы стереть. Можно вести пальцем'
      : t ? `Касайтесь дней — «${t.name}». Можно вести пальцем`
      : 'Быстрая отметка';
  }
  function renderChipsFull() {
    const chips = S.types.map(t =>
      `<button class="chip${paint === t.id ? ' on' : ''}" data-paint="${esc(t.id)}" aria-pressed="${paint === t.id}">${swatch(t)}${esc(t.name)}</button>`).join('');
    $('#paint-chips').innerHTML = chips +
      `<button class="chip erase${paint === 'erase' ? ' on' : ''}" data-paint="erase" aria-pressed="${paint === 'erase'}"><span class="sw">✕</span>Стереть</button>`;
    fitChips();
  }

  // Строка смен прокручивается, но на экране только целые кнопки:
  // сколько кнопок влезает целиком — столько растягиваем на всю ширину строки
  function fitChips(row = $('#paint-chips')) {
    const chips = [...row.children];
    if (!chips.length) return;
    chips.forEach(c => { c.style.minWidth = ''; });
    const W = row.clientWidth;
    if (!W) return;
    const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
    const ws = chips.map(c => c.getBoundingClientRect().width);
    let used = 0, k = 0;
    while (k < ws.length && used + ws[k] + (k ? gap : 0) <= W + 0.5) { used += ws[k] + (k ? gap : 0); k++; }
    if (k === ws.length || k === 0) return; // всё влезает или не влезает даже одна
    const extra = (W - used) / k;
    chips.forEach((c, i) => { c.style.minWidth = `${ws[i] + extra}px`; });
  }
  window.addEventListener('resize', () => { fitChips(); document.querySelectorAll('.sheet .chips.one').forEach(r => fitChips(r)); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitChips());

  function diffHtml(a, b, f, pm) {
    const d = a - b;
    if (Math.abs(d) < 0.005) return `<span class="diff eq">как в ${MONTHS_PREP[pm]}</span>`;
    return `<span class="diff ${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : '−'}${f(Math.abs(d))} к ${MONTHS_DAT[pm]}</span>`;
  }

  function renderSummary() {
    const { y, m } = view;
    const r = monthCalc(y, m);
    const [py, pm] = m ? [y, m - 1] : [y - 1, 11];
    const p = monthCalc(py, pm);
    const st = S.settings;
    const t = new Date();
    const isCur = t.getFullYear() === y && t.getMonth() === m;

    const hasPrev = p.shifts > 0 || p.gross !== 0;
    const empty = !Object.keys(S.days).some(k => k.startsWith(`${y}-${pad(m + 1)}-`));
    $('#tiles').hidden = empty;
    $('#breakdown').hidden = empty;
    if (empty) {
      shown.gross = 0; shown.hours = 0; shown.shifts = 0;
      $('#income').innerHTML = `
        <span class="eyebrow">${MONTHS[m]} ${y}</span>
        <div class="mini" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="--i:${i}"${i % 4 < 2 ? ' class="on"' : ''}></i>`).join('')}</div>
        <div class="big muted">0<small>₸</small></div>
        <p class="sub">Смен пока нет. Отметьте дни в календаре или заполните месяц по графику.</p>
        <button class="btn soft compact" data-fill>Заполнить ${MONTHS[m].toLowerCase()}</button>`;
      return;
    }

    let progress = '', barTo = null;
    if (isCur && r.gross > 0) {
      // сегодняшняя смена считается заработанной, только когда она закончилась
      const tk = todayKey();
      const te = S.days[tk], tt = te && typeById(te.t);
      let todayDone = true;
      if (tt && tt.work) {
        const sh = shiftOf(tt, te), now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes();
        if (sh.mode === 'time') { const a = mins(sh.start), b = mins(sh.end); todayDone = b > a ? nowMin >= b : false; }
        else todayDone = false;
      }
      const upto = todayDone ? tk : keyOfDate(new Date(now0().getFullYear(), now0().getMonth(), now0().getDate() - 1));
      const done = upto.startsWith(`${y}-${pad(m + 1)}-`) ? monthCalc(y, m, upto).gross : 0;
      const left = Object.keys(S.days).filter(k => k.startsWith(`${y}-${pad(m + 1)}-`) && (k > tk || (k === tk && !todayDone)) && (typeById(S.days[k].t) || {}).work).length;
      const pct = Math.min(100, Math.max(0, Math.round(done / r.gross * 100)));
      barTo = pct;
      progress = `<div class="progress"><div class="bar" aria-hidden="true"><i style="width:${shown.bar ?? 0}%"></i></div>
        <div class="sub"><span>Уже заработано <b>${fmtMoney(done)}</b></span><span>${left ? `ещё ${left} ${plural(left, ['смена', 'смены', 'смен'])} · ${fmtMoney(r.gross - done)}` : 'месяц закрыт'}</span></div></div>`;
    }
    $('#income').innerHTML = `
      <span class="eyebrow">${r.netMode ? 'На руки' : 'Начислено'} за ${MONTHS[m].toLowerCase()}</span>
      <div class="big"><span id="big-num"></span><small>₸</small></div>
      <div class="sub">
        ${st.showNet && r.tax > 0 ? `<span>на руки <b>${fmtMoney(r.net)}</b></span>` : ''}
        ${hasPrev ? diffHtml(r.gross, p.gross, fmtMoney, pm) : ''}
      </div>${r.advance > 0 ? `<div class="split">
        <div><small>Авансы · ${r.withdrawals.length} ${plural(r.withdrawals.length, ['вывод', 'вывода', 'выводов'])}</small><b>${fmtMoney(r.advance)}</b></div>
        <div><small>К зарплате</small><b>${fmtMoney(r.payout)}</b></div>
      </div>` : ''}${progress}`;

    const avg = r.shifts ? r.gross / r.shifts : 0;
    $('#tiles').innerHTML = `
      <div class="tile"><span class="eyebrow">Часы</span><span class="v" id="t-hours"></span>${hasPrev ? diffHtml(r.hours, p.hours, fmtH, pm).replace(/ к \S+| как в \S+/, '') : '<span class="diff eq">оплачено</span>'}</div>
      <div class="tile"><span class="eyebrow">Смены</span><span class="v" id="t-shifts"></span>${hasPrev ? diffHtml(r.shifts, p.shifts, String, pm).replace(/ к \S+| как в \S+/, '') : '<span class="diff eq">за месяц</span>'}</div>
      <div class="tile"><span class="eyebrow">За смену</span><span class="v">${avg ? fmtK(avg) : '—'}${avg ? '<small>₸</small>' : ''}</span><span class="diff eq">в среднем</span></div>`;

    if ((shown.gross ?? null) !== null && shown.gross !== Math.round(r.gross)) restart($('#income'), 'shine');
    countTo($('#big-num'), 'gross', Math.round(r.gross), v => nf0.format(Math.round(v)));
    countTo($('#t-hours'), 'hours', r.hours, (v, end) => fmtH(end ? v : Math.round(v)));
    countTo($('#t-shifts'), 'shifts', r.shifts, v => String(Math.round(v)));
    const bar = $('#income .bar i');
    if (bar && barTo != null) { requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = `${barTo}%`; })); shown.bar = barTo; }
    else shown.bar = 0;

    const rows = [];
    if (r.base) rows.push(`<div class="row"><span>По ставке<small>${fmtH(r.hours)} ч оплачено × ${fmtMoney(st.rate)}</small></span><b>${fmtMoney(r.base)}</b></div>`);
    if (r.nightPay) rows.push(`<div class="row"><span>Ночные +${fmtH(num(st.nightPct))}%<small>${fmtH(r.night)} ч</small></span><b>${fmtMoney(r.nightPay)}</b></div>`);
    if (r.hol) rows.push(`<div class="row"><span>Праздничные ×${fmtH(num(st.holidayMult))}<small>${fmtH(r.holHours)} ч в праздники</small></span><b>${fmtMoney(r.hol)}</b></div>`);
    const mPrefix = `${y}-${pad(m + 1)}-`;
    for (const b of r.bonuses) if (b.amount) {
      const part = (b.from && b.from.startsWith(mPrefix)) || (b.to && b.to.startsWith(mPrefix));
      rows.push(`<div class="row"><span>${esc(b.name)}<small>${b.kind === 'pct' ? `${fmtH(b.value)}% от ставки` : 'в месяц'}${part ? ` · ${bonusPeriod(b)}` : ''}</small></span><b>${fmtMoney(b.amount)}</b></div>`);
    }
    if (r.extra) rows.push(`<div class="row"><span>Разовые доплаты и вычеты</span><b>${fmtMoney(r.extra)}</b></div>`);
    if (rows.length) {
      rows.push(`<div class="row total"><span>${r.netMode ? 'На руки' : 'Начислено'}${r.netMode && !(r.advance > 0) ? `<small>зарплата придёт ${payText(y, m)}</small>` : ''}</span><b>${fmtMoney(r.gross)}</b></div>`);
      if (r.tax > 0) {
        if (r.opv) rows.push(`<div class="row minus"><span>ОПВ ${fmtH(num(st.opvPct))}%<small>пенсионные взносы</small></span><b>−${fmtMoney(r.opv)}</b></div>`);
        if (r.vosms) rows.push(`<div class="row minus"><span>ВОСМС ${fmtH(num(st.vosmsPct))}%<small>медстрахование</small></span><b>−${fmtMoney(r.vosms)}</b></div>`);
        if (num(st.ipnPct)) rows.push(`<div class="row minus"><span>ИПН ${fmtH(num(st.ipnPct))}%<small>${r.ipn ? `с ${fmtMoney(r.ipnBase)} после вычета` : `доход меньше вычета ${fmtMoney(num(st.deduction))}`}</small></span><b>${r.ipn ? '−' : ''}${fmtMoney(r.ipn)}</b></div>`);
        rows.push(`<div class="row total"><span>На руки</span><b>${fmtMoney(r.net)}</b></div>`);
      }
      if (r.advance > 0) {
        for (const x of r.withdrawals) {
          const a = parseKey(x.shifts[0]).getDate(), z = parseKey(x.shifts[x.shifts.length - 1]).getDate();
          rows.push(`<div class="row adv"><span>Аванс ${parseKey(x.date).getDate()} ${MONTHS_GEN[parseKey(x.date).getMonth()]}<small>${x.shifts.length} ${plural(x.shifts.length, ['смена', 'смены', 'смен'])} · ${a === z ? `${a}` : `${a}–${z}`} ${MONTHS_GEN[m]}</small></span><b>−${fmtMoney(x.amount)}</b></div>`);
        }
        rows.push(`<div class="row total"><span>Остаток к зарплате<small>придёт ${payText(y, m)}</small></span><b>${fmtMoney(r.payout)}</b></div>`);
      }
    }
    const used = S.types.filter(tp => r.byType[tp.id]).map(tp =>
      `<span class="chip">${swatch(tp)}${esc(tp.name)} × ${r.byType[tp.id]}</span>`).join('');
    $('#breakdown').innerHTML = `<h2>Расчёт за ${MONTHS[m].toLowerCase()}</h2>` +
      (rows.length ? `<div class="rows">${rows.join('')}</div>` : '<p class="empty">В этом месяце пока нет смен. Отметьте дни в календаре или заполните по графику.</p>') +
      (used ? `<div class="used">${used}</div>` : '');
    renderBackup();
  }

  // Напоминание о резервной копии: если отметок много, а копии не было больше 30 дней
  function renderBackup() {
    const el = $('#backup');
    const n = Object.keys(S.days).length;
    const last = S.settings.lastBackup ? (Date.now() - new Date(S.settings.lastBackup).getTime()) / 864e5 : Infinity;
    if (n < 5 || last < 30) { el.hidden = true; return; }
    el.innerHTML = `<span><b>Сохраните резервную копию</b><small>${Number.isFinite(last) ? `последняя — ${Math.floor(last)} ${plural(Math.floor(last), ['день', 'дня', 'дней'])} назад` : 'отметки хранятся только на этом телефоне'}</small></span>
      <button class="pill" data-backup>Сохранить</button>`;
    el.hidden = false;
  }
  const markBackup = () => { S.settings.lastBackup = new Date().toISOString(); save(); renderBackup(); };

  /* ---------- Выбор месяца ---------- */
  function openMonthPicker() {
    let year = view.y;
    const now = new Date();
    openSheet(`${head('Выбор месяца')}
      <div class="yearbar"><button class="icon-btn" data-y="-1" aria-label="Предыдущий год"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
        <b id="mp-year"></b><button class="icon-btn" data-y="1" aria-label="Следующий год"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>
      <div class="mgrid" id="mp-grid"></div>
      <div class="day-total" id="mp-total"></div>`, {
      onMount(api) {
        const r = api.el;
        const draw = () => {
          r.querySelector('#mp-year').textContent = year;
          let sum = 0, shifts = 0;
          r.querySelector('#mp-grid').innerHTML = MONTHS_SHORT.map((name, i) => {
            const c = monthCalc(year, i);
            sum += c.net; shifts += c.shifts;
            const cls = ['mcell'];
            if (year === view.y && i === view.m) cls.push('on');
            if (year === now.getFullYear() && i === now.getMonth()) cls.push('now');
            if (c.shifts) cls.push('has');
            const al = `${MONTHS[i]} ${year}: ${c.shifts ? `${c.shifts} ${plural(c.shifts, ['смена', 'смены', 'смен'])}, ${fmtMoney(c.net)}` : 'смен нет'}`;
            return `<button class="${cls.join(' ')}" data-m="${i}" aria-label="${esc(al)}"${year === view.y && i === view.m ? ' aria-current="true"' : ''}><b>${name}</b><small aria-hidden="true">${c.shifts ? fmtK(c.net) + ' ₸' : '—'}</small></button>`;
          }).join('');
          r.querySelector('#mp-total').innerHTML = `<span>За ${year} год · ${shifts} ${plural(shifts, ['смена', 'смены', 'смен'])}</span><b>${fmtMoney(sum)}</b>`;
        };
        r.addEventListener('click', ev => {
          const b = ev.target.closest('button'); if (!b) return;
          if (b.dataset.y) { year += +b.dataset.y; draw(); }
          else if (b.dataset.m) {
            const d = (year - view.y) * 12 + +b.dataset.m - view.m;
            api.close();
            if (d) goMonth(d);
          }
        });
        draw();
      },
    });
  }

  function applyTheme() {
    const th = S.settings.theme;
    if (th === 'dark' || th === 'light') document.documentElement.dataset.theme = th;
    else delete document.documentElement.dataset.theme;
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#0c0b10';
  }

  function goMonth(delta) {
    view.m += delta;
    if (view.m < 0) { view.m = 11; view.y--; }
    if (view.m > 11) { view.m = 0; view.y++; }
    render();
    Sound.swipe(delta);
    play($('#month-btn .mrow'), delta > 0 ? 'tickUp' : 'tickDown', 480);
    play($('#month-btn .yr'), delta > 0 ? 'tickUp' : 'tickDown', 480, 30);
    play(grid, delta > 0 ? 'inNext' : 'inPrev', 380);
    ['#next-shift', '#income', '#tiles', '#breakdown'].forEach((sel, i) => { const el = $(sel); if (el && !el.hidden) play(el, 'rise', 420, i * 40); });
  }

  /* ---------- Календарь: касания ---------- */
  let stroke = null;
  let suppressClick = false;

  grid.addEventListener('pointerdown', ev => {
    if (!paint) return;
    const cell = ev.target.closest('.cell');
    if (!cell) return;
    ev.preventDefault();
    pushUndo();
    const cur = S.days[cell.dataset.k];
    stroke = { mode: paint === 'erase' || (cur && cur.t === paint) ? 'erase' : 'set', seen: new Set() };
    paintCell(cell.dataset.k, cell, ev);
    try { grid.setPointerCapture(ev.pointerId); } catch (e) { /* не важно */ }
  });
  grid.addEventListener('pointermove', ev => {
    if (!stroke) return;
    const el = document.elementFromPoint(ev.clientX, ev.clientY);
    const cell = el && el.closest('.cell');
    if (cell && grid.contains(cell)) paintCell(cell.dataset.k, cell, ev);
  });
  const endStroke = () => { if (stroke) { stroke = null; save(); renderSummary(); } };
  grid.addEventListener('pointerup', endStroke);
  grid.addEventListener('pointercancel', endStroke);
  grid.addEventListener('contextmenu', e => e.preventDefault());

  function paintCell(k, cell, ev) {
    if (stroke.seen.has(k)) return;
    stroke.seen.add(k);
    const cur = S.days[k];
    // точка касания внутри клетки — заливка растёт из неё
    let x = 50, y = 50;
    if (cell && ev) { const r = cell.getBoundingClientRect(); x = Math.round((ev.clientX - r.left) / r.width * 100); y = Math.round((ev.clientY - r.top) / r.height * 100); }
    if (stroke.mode === 'erase') { if (cur) { ghostCell(cell); Sound.erase(); } delete S.days[k]; }
    else { S.days[k] = cur && cur.note ? { t: paint, note: cur.note } : { t: paint }; popKeys.set(k, { d: 0, x, y, tap: true }); Sound.tap(stroke.seen.size - 1); }
    renderGrid();
  }

  grid.addEventListener('click', ev => {
    if (paint || suppressClick) return;
    const cell = ev.target.closest('.cell');
    if (cell) openDay(cell.dataset.k);
  });

  // Свайп по календарю: месяц едет за пальцем, затем уезжает или возвращается на место
  let sx = null, sy = 0, swiping = false, sdx = 0;
  grid.addEventListener('touchstart', e => {
    if (paint) return;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; swiping = false; sdx = 0;
  }, { passive: true });
  grid.addEventListener('touchmove', e => {
    if (paint || sx == null) return;
    const dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
    if (!swiping && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) { swiping = true; grid.style.transition = 'none'; }
    if (!swiping) return;
    sdx = dx;
    grid.style.transform = `translateX(${dx * 0.85}px)`;
    grid.style.opacity = String(1 - Math.min(Math.abs(dx) / 500, 0.45));
  }, { passive: true });
  const endSwipe = () => {
    if (!swiping) { sx = null; return; }
    const dx = sdx;
    sx = null; swiping = false;
    if (Math.abs(dx) > 60) {
      suppressClick = true; setTimeout(() => { suppressClick = false; }, 400);
      const dir = dx < 0 ? 1 : -1;
      grid.style.transition = 'transform .16s cubic-bezier(.4, 0, 1, 1), opacity .16s';
      grid.style.transform = `translateX(${dx < 0 ? -45 : 45}%)`;
      grid.style.opacity = '0';
      setTimeout(() => { grid.style.transition = 'none'; grid.style.transform = ''; grid.style.opacity = ''; goMonth(dir); requestAnimationFrame(() => { grid.style.transition = ''; }); }, 160);
    } else {
      grid.style.transition = 'transform .3s cubic-bezier(.22, 1, .36, 1), opacity .3s';
      grid.style.transform = ''; grid.style.opacity = '';
    }
  };
  grid.addEventListener('touchend', endSwipe);
  grid.addEventListener('touchcancel', endSwipe);

  $('#paint-chips').addEventListener('click', e => {
    const b = e.target.closest('[data-paint]');
    if (!b) return;
    paint = paint === b.dataset.paint ? null : b.dataset.paint;
    renderChips(); grid.classList.toggle('painting', !!paint);
  });
  $('#prev').onclick = () => goMonth(-1);
  $('#next').onclick = () => goMonth(1);
  $('#today-btn').onclick = () => { const t = new Date(); const d = (t.getFullYear() - view.y) * 12 + t.getMonth() - view.m; if (d) goMonth(d); };
  $('#undo-btn').onclick = undo;
  $('#settings-btn').onclick = () => { restart($('#settings-btn'), 'tap'); openSettings(); };
  ['#prev', '#next', '#today-btn', '#undo-btn'].forEach(sel => $(sel).addEventListener('click', () => restart($(sel), 'tap')));
  $('#month-btn').onclick = openMonthPicker;
  // Звук выбора: кнопки смен, сегменты, месяцы, цвета; щелчок переключателей
  document.addEventListener('click', ev => {
    if (ev.target.closest('.chip:not(.used .chip), .seg button, .mcell, .colors button')) Sound.select();
  }, true);
  document.addEventListener('change', ev => {
    const t = ev.target;
    if (t.matches && t.matches('.toggle input')) {
      if (t.dataset.s === 'sound') { if (t.checked) setTimeout(() => Sound.toggle(true), 0); }
      else Sound.toggle(t.checked);
    }
  }, true);
  ['touchstart', 'pointerdown'].forEach(e => document.addEventListener(e, () => Sound.unlock(), { once: true, passive: true }));
  $('#next-shift').onclick = () => { const k = $('#next-shift').dataset.k; if (k) openDay(k); };
  $('#income').addEventListener('click', ev => { if (ev.target.closest('[data-fill]')) openAutofill(); });
  $('#backup').addEventListener('click', ev => { if (ev.target.closest('[data-backup]')) exportFile(); });
  $('#autofill-btn').onclick = () => { restart($('#autofill-btn'), 'tap'); openAutofill(); };
  document.addEventListener('keydown', e => {
    if (document.querySelector('.sheet-wrap') || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
    if (e.key === 'ArrowLeft') goMonth(-1);
    if (e.key === 'ArrowRight') goMonth(1);
    if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); undo(); }
  });

  /* ---------- Тост ---------- */
  let toastTimer;
  function toast(msg, action) {
    const el = $('#toast');
    const info = /^(Не |Нужен|В этом месяце нечего|Обновляю|Вышла|Сохранённые данные повреждены|Что-то пошло|Нет доступа)/.test(msg);
    const icon = info
      ? '<svg class="ti" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.01"/></svg>'
      : '<svg class="ti ok" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.8 2.8L16.5 9.5"/></svg>';
    el.innerHTML = `${icon}<span class="tm">${esc(msg)}</span>${action ? `<button>${esc(action.label)}</button>` : ''}`;
    el.classList.remove('show'); void el.offsetWidth;
    if (info) Sound.info();
    el.hidden = false;
    requestAnimationFrame(() => el.classList.add('show'));
    const hide = () => { el.classList.remove('show'); setTimeout(() => { el.hidden = true; }, 220); };
    if (action) el.querySelector('button').onclick = () => { action.fn(); hide(); };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hide, 5000);
  }

  /* ---------- Нижние листы ---------- */
  function openSheet(html, opts = {}) {
    const wrap = document.createElement('div');
    wrap.className = 'sheet-wrap';
    wrap.innerHTML = `<div class="backdrop"></div><div class="sheet" role="dialog" aria-modal="true"><div class="grabber"></div>${html}</div>`;
    if (wrap.querySelector('.sheet-foot')) wrap.querySelector('.sheet').classList.add('has-foot');
    document.body.appendChild(wrap);
    document.documentElement.classList.add('locked');
    requestAnimationFrame(() => wrap.classList.add('open'));
    let closed = false;
    const close = () => {
      if (closed) return; closed = true;
      wrap.classList.remove('open');
      setTimeout(() => {
        wrap.remove();
        if (!document.querySelector('.sheet-wrap')) document.documentElement.classList.remove('locked');
        if (back && back.isConnected && back.focus) { try { back.focus({ preventScroll: true }); } catch (e) { /* без фокуса */ } }
      }, 260);
      opts.onClose && opts.onClose();
    };
    wrap.querySelector('.backdrop').addEventListener('click', close);
    wrap.addEventListener('click', e => { if (e.target.closest('[data-close]')) close(); });
    wrap.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    // Смахнуть лист вниз, чтобы закрыть (как в iOS)
    const sheet = wrap.querySelector('.sheet'), bd = wrap.querySelector('.backdrop');
    let sy = null, dy = 0, drag = false, t0 = 0;
    sheet.addEventListener('touchstart', e => {
      sy = sheet.scrollTop > 0 || e.target.closest('input, textarea, select, .chips.one') ? null : e.touches[0].clientY;
      dy = 0; drag = false; t0 = Date.now();
    }, { passive: true });
    sheet.addEventListener('touchmove', e => {
      if (sy == null) return;
      dy = e.touches[0].clientY - sy;
      if (!drag && dy > 8 && sheet.scrollTop <= 0) { drag = true; sheet.style.transition = 'none'; bd.style.transition = 'none'; }
      if (drag) {
        e.preventDefault(); const y = Math.max(0, dy);
        sheet.style.transform = `translateY(${y}px)`; bd.style.opacity = String(Math.max(0, 1 - y / 500));
        const gb = sheet.querySelector('.grabber'); if (gb) gb.style.width = `${36 + Math.min(y / 5, 28)}px`;
      }
    }, { passive: false });
    sheet.addEventListener('touchend', () => {
      if (!drag) { sy = null; return; }
      sheet.style.transition = ''; bd.style.transition = '';
      const gb = sheet.querySelector('.grabber'); if (gb) gb.style.width = '';
      const fast = dy / Math.max(1, Date.now() - t0) > 0.5;
      if (dy > 130 || (fast && dy > 40)) { sheet.style.transform = 'translateY(100%)'; bd.style.opacity = '0'; close(); }
      else { sheet.style.transform = ''; bd.style.opacity = ''; }
      sy = null; drag = false;
    });
    // Доступность: окно подписано своим заголовком, фокус переходит в окно и возвращается назад
    const h2 = sheet.querySelector('.sheet-head h2');
    if (h2) { h2.id = h2.id || `sh-${uid()}`; sheet.setAttribute('aria-labelledby', h2.id); }
    sheet.tabIndex = -1;
    const back = document.activeElement;
    setTimeout(() => { if (!closed) { try { sheet.focus({ preventScroll: true }); } catch (e) { /* без фокуса */ } } }, 60);
    const api = { el: sheet, close };
    opts.onMount && opts.onMount(api);
    return api;
  }
  const head = (title, eyebrow = '') => `<div class="sheet-head"><div>${eyebrow ? `<span class="eyebrow">${eyebrow}</span>` : ''}<h2>${title}</h2></div><button class="icon-btn" data-close aria-label="Закрыть">×</button></div>`;

  function ask(text, okLabel = 'Удалить', danger = true) {
    return new Promise(res => {
      let ok = false;
      openSheet(`<p class="ask-text">${esc(text)}</p><div class="row-btns"><button class="btn" data-close>Отмена</button><button class="btn ${danger ? 'danger' : 'primary'}" data-ok>${esc(okLabel)}</button></div>`, {
        onMount(api) { api.el.querySelector('[data-ok]').onclick = () => { ok = true; api.close(); }; },
        onClose() { res(ok); },
      });
    });
  }

  /* ---------- Карточка «Время и ставка» (день и тип смены) ---------- */
  const ICON = {
    save: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M5 19h14"/></svg>',
    copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
    load: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M5 19h14"/></svg>',
    paste: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="5" width="14" height="16" rx="3"/><path d="M9 3h6v4H9zM9 12h6M9 16h4"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    coins: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6.5" width="18" height="11" rx="2.5"/><circle cx="12" cy="12" r="2.4"/><path d="M6.5 10v4M17.5 10v4"/></svg>',
  };
  // Состояние редактора смены из типа и изменений дня
  function workState(t, e) {
    const sh = shiftOf(t, e);
    return {
      mode: sh.mode,
      start: sh.start || t.start || '08:00',
      end: sh.end || t.end || '20:00',
      breaks: (sh.breaks || t.breaks || []).map(b => [b[0], b[1]]),
      h: fmtNum(sh.length), b: fmtNum(sh.brk), n: fmtNum(sh.night),
      rate: e && e.r != null ? fmtNum(e.r) : '',
      rateDefault: typeRate(t),
    };
  }
  function workSpan(w) {
    if (w.mode === 'time') {
      const sp = calcSpan(w.start, w.end, w.breaks.filter(b => b[0] && b[1]));
      if (sp) return sp;
    }
    const length = num(w.h);
    return { length, brk: Math.min(num(w.b), length), night: num(w.n) };
  }
  // Что в этом дне отличается от типа смены
  function overridesFrom(t, w) {
    const o = {};
    if (w.mode !== (t.start && t.end ? 'time' : 'dur')) o.m = w.mode;
    if (w.mode === 'time') {
      if (w.start !== t.start) o.s = w.start;
      if (w.end !== t.end) o.e = w.end;
      const br = w.breaks.filter(b => b[0] && b[1]).map(b => [b[0], b[1]]);
      if (JSON.stringify(br) !== JSON.stringify(t.breaks || [])) o.br = br;
    } else {
      if (num(w.h) !== num(t.hours)) o.h = num(w.h);
      if (num(w.b) !== num(t.brk)) o.b = num(w.b);
      if (num(w.n) !== num(t.night)) o.n = num(w.n);
    }
    if (String(w.rate).trim() !== '' && num(w.rate) !== w.rateDefault) o.r = num(w.rate);
    return o;
  }
  // Записать время, перерывы и ставку в тип смены
  function applyToType(t, w, blankRateClears) {
    if (w.mode === 'time') {
      t.start = w.start; t.end = w.end;
      t.breaks = w.breaks.filter(b => b[0] && b[1]).map(b => [b[0], b[1]]);
    } else { delete t.start; delete t.end; delete t.breaks; }
    const sp = workSpan(w);
    t.hours = sp.length; t.brk = sp.brk; t.night = sp.night;
    const r = String(w.rate).trim();
    if (r !== '' && num(r) > 0 && num(r) !== num(S.settings.rate)) t.rate = num(r);
    else if (r !== '' || blankRateClears) delete t.rate;
  }
  function nextBreak(w) {
    const a = mins(w.start) ?? 480, b = mins(w.end) ?? 1200;
    const len = ((b - a + 1440) % 1440) || 1440;
    const last = w.breaks.length ? mins(w.breaks[w.breaks.length - 1][1]) : null;
    const s0 = last != null ? last + 60 : a + Math.round(len / 2 / 30) * 30;
    return [hm(s0), hm(s0 + 30)];
  }
  function workCardHtml(w, rateLabel) {
    return `<section class="pane" id="wc">
      <div class="pane-head"><span class="pane-ico">${ICON.clock}</span><b>Время и ставка</b>
        <span class="seg" id="wc-mode"><button data-v="time">Время</button><button data-v="dur">Часы</button></span></div>
      <div class="stack" id="wc-body"></div>
      <label class="field">${rateLabel}<span class="inp-unit"><input id="wc-r" inputmode="decimal" placeholder="${esc(nf2.format(w.rateDefault))}" value="${esc(w.rate)}"><i>₸</i></span></label>
      <div class="pane-foot" id="wc-foot"></div>
    </section>`;
  }
  function bindWorkCard(root, w, onChange) {
    const body = root.querySelector('#wc-body');
    const draw = () => {
      root.querySelectorAll('#wc-mode button').forEach(b => b.classList.toggle('on', b.dataset.v === w.mode));
      if (w.mode === 'time') {
        body.innerHTML = `<div class="fields2">
            <label class="field">Начало<input type="time" id="wc-s" value="${esc(w.start)}"></label>
            <label class="field">Конец<input type="time" id="wc-e" value="${esc(w.end)}"></label></div>
          <div class="breaks">
            <div class="breaks-head"><span>Перерывы без оплаты</span><b id="wc-brk"></b></div>
            ${w.breaks.map((b, i) => `<div class="brow" data-i="${i}">
              <input type="time" data-k="0" value="${esc(b[0])}" aria-label="Начало перерыва"><span>–</span>
              <input type="time" data-k="1" value="${esc(b[1])}" aria-label="Конец перерыва">
              <button class="x" data-delbr aria-label="Удалить перерыв">×</button></div>`).join('')}
            <button class="addline" id="wc-addbr">+ Добавить перерыв</button>
          </div>`;
      } else {
        body.innerHTML = `<div class="fields3">
          <label class="field">Смена, ч<input id="wc-h" inputmode="decimal" value="${esc(w.h)}"></label>
          <label class="field">Без оплаты<input id="wc-b" inputmode="decimal" value="${esc(w.b)}"></label>
          <label class="field">Ночных<input id="wc-n" inputmode="decimal" value="${esc(w.n)}"></label></div>`;
      }
      brkLabel();
    };
    const brkLabel = () => {
      const el = root.querySelector('#wc-brk');
      if (el) { const sp = workSpan(w); el.textContent = sp.brk ? fmtDur(sp.brk) : 'нет'; }
    };
    const onInput = ev => {
      const i = ev.target;
      if (i.id === 'wc-s') w.start = i.value;
      else if (i.id === 'wc-e') w.end = i.value;
      else if (i.id === 'wc-h') w.h = i.value;
      else if (i.id === 'wc-b') w.b = i.value;
      else if (i.id === 'wc-n') w.n = i.value;
      else if (i.dataset.k) w.breaks[+i.closest('.brow').dataset.i][+i.dataset.k] = i.value;
      else return;
      brkLabel(); onChange();
    };
    body.addEventListener('input', onInput);
    body.addEventListener('change', onInput);
    body.addEventListener('click', ev => {
      const b = ev.target.closest('button');
      if (!b) return;
      if (b.id === 'wc-addbr') w.breaks.push(nextBreak(w));
      else if ('delbr' in b.dataset) w.breaks.splice(+b.closest('.brow').dataset.i, 1);
      else return;
      draw(); onChange();
    });
    root.querySelector('#wc-mode').addEventListener('click', ev => {
      const b = ev.target.closest('button');
      if (!b || b.dataset.v === w.mode) return;
      if (b.dataset.v === 'dur') { const sp = workSpan(w); w.h = fmtNum(sp.length); w.b = fmtNum(sp.brk); w.n = fmtNum(sp.night); }
      w.mode = b.dataset.v;
      draw(); onChange();
    });
    root.querySelector('#wc-r').addEventListener('input', ev => { w.rate = ev.target.value; onChange(); });
    draw();
  }
  const setWorkFoot = (root, c) => {
    const f = root.querySelector('#wc-foot');
    const adv = num(S.settings.advancePct) > 0 && c.base ? c.base * num(S.settings.advancePct) / 100 : 0;
    const when = adv && c.key ? advancePlan().byShift[c.key] : null;
    const advTxt = adv ? `аванс ${fmtH(num(S.settings.advancePct))}% — ${fmtMoney(adv)}${when ? ` · вывод ${parseKey(when).getDate()} ${MONTHS_GEN[parseKey(when).getMonth()]}` : c.key ? ' · придёт с зарплатой' : ''}` : '';
    if (f) f.innerHTML = `<span>${fmtH(c.hours)} ч × ${fmtMoney(c.rate)}${c.night ? `<small>из них ночных ${fmtH(c.night)} ч</small>` : ''}${advTxt ? `<small>${advTxt}</small>` : ''}</span><b>${fmtMoney(c.base)}</b>`;
  };

  /* ---------- День ---------- */
  function openDay(k) {
    const e0 = S.days[k] || null;
    const dt = parseKey(k);
    let sel = e0 && typeById(e0.t) ? e0.t : null;
    let w = null;
    const xs = (Array.isArray(e0?.xs) ? e0.xs : num(e0?.x) ? [{ n: 'Доплата', a: num(e0.x) }] : [])
      .map(x => ({ n: x.n || '', a: fmtNum(Math.abs(num(x.a))), neg: num(x.a) < 0 }));
    let note = e0?.note || '';
    const holDefault = !!(HOLIDAYS_DATED[k] || HOLIDAYS[k.slice(5)]);
    let holOn = !!holidayName(k);
    const holOverride = () => holOn === holDefault ? undefined : holOn;
    const hname = holidayName(k);

    const payLbl = isPayDay(dt) ? ` · период зарплаты за ${MONTHS[(dt.getMonth() + 11) % 12].toLowerCase()}` : '';
    openSheet(`${head(`${dt.getDate()} ${MONTHS_GEN[dt.getMonth()]} ${dt.getFullYear()}`, `${WD_FULL[(dt.getDay() + 6) % 7]}${hname ? ' · ' + esc(hname) : ''}${payLbl}`)}
      <div class="chips one" id="d-types"></div>
      <p class="dayoff" id="d-off" hidden>Выходной — смены нет. Выберите вид смены выше, чтобы отметить день.</p>
      <div class="stack gap14" id="d-work"></div>
      <section class="pane" id="d-add">
        <div class="pane-head"><span class="pane-ico">${ICON.coins}</span><b>Надбавки и доплаты</b></div>
        <div class="rows" id="d-auto"></div>
        <label class="line flat" id="d-holline"><span>Праздничный день<small id="d-holsub"></small></span><span class="toggle"><input type="checkbox" switch id="d-hol"${holOn ? ' checked' : ''}><i></i></span></label>
        <div class="stack" id="d-xs"></div>
        <button class="addline" id="d-addx">+ Доплата или вычет</button>
      </section>
      <div class="group" id="d-wdgroup"><label class="line"><span>Вывожу аванс в этот день<small id="d-wdsub"></small></span><span class="toggle"><input type="checkbox" switch id="d-wd"${S.wd && S.wd[k] ? ' checked' : ''}><i></i></span></label></div>
      <label class="field" id="d-noteline">Заметка<textarea id="d-note" rows="2" placeholder="Подмена, переработка, кто менял…">${esc(note)}</textarea></label>
      <div class="stack" id="d-actions"></div>
      <div class="sheet-foot">
        <div class="foot-stats"><span><small>Оплачено</small><b id="f-h">—</b></span><span><small>За день</small><b id="f-sum">0 ₸</b></span></div>
        <button class="btn primary" id="d-save">Сохранить</button>
      </div>`, {
      onMount(api) {
        const root = api.el;
        const entry = () => {
          const t = typeById(sel);
          if (!t) return null;
          const out = { t: sel };
          if (t.work && w) Object.assign(out, overridesFrom(t, w));
          const list = xs.filter(x => num(x.a)).map(x => ({ n: x.n.trim(), a: (x.neg ? -1 : 1) * Math.abs(num(x.a)) }));
          if (list.length) out.xs = list;
          if (note.trim()) out.note = note.trim();
          return out;
        };
        const calc = () => {
          const keep = S.hol[k];
          if (holOverride() === undefined) delete S.hol[k]; else S.hol[k] = holOverride();
          const c = dayCalc(k, entry());
          if (keep === undefined) delete S.hol[k]; else S.hol[k] = keep;
          return c;
        };
        const renderTypes = () => {
          const row = root.querySelector('#d-types');
          row.innerHTML = S.types.map(t => `<button class="chip${sel === t.id ? ' on' : ''}" data-t="${esc(t.id)}" aria-pressed="${sel === t.id}">${swatch(t)}${esc(t.name)}</button>`).join('') +
            `<button class="chip erase${!sel ? ' on' : ''}" data-t=""><span class="sw">—</span>Выходной</button>`;
          requestAnimationFrame(() => {
            fitChips(row);
            const on = row.querySelector('.on');
            if (on && (on.offsetLeft + on.offsetWidth > row.scrollLeft + row.clientWidth || on.offsetLeft < row.scrollLeft)) row.scrollLeft = on.offsetLeft;
          });
        };
        const renderWork = () => {
          const t = typeById(sel);
          const box = root.querySelector('#d-work');
          w = t && t.work ? workState(t, sel === e0?.t ? e0 : null) : null;
          box.innerHTML = w ? workCardHtml(w, `Ставка в час${num(t.rate) > 0 ? ` (у этого вида ${fmtMoney(t.rate)})` : ''}`) : '';
          if (w) bindWorkCard(box, w, update);
          play(box, 'rise', 320);
          root.querySelector('#d-add').hidden = !t;
          root.querySelector('#d-holline').hidden = !(t && t.work);
          root.querySelector('#d-noteline').hidden = !t;
          root.querySelector('#d-off').hidden = !!t;
        };
        const renderXs = () => {
          root.querySelector('#d-xs').innerHTML = xs.map((x, i) => `<div class="xrow" data-i="${i}">
            <button class="sign${x.neg ? ' neg' : ''}" data-sign aria-label="${x.neg ? 'Вычет' : 'Доплата'}">${x.neg ? '−' : '+'}</button>
            <input data-f="n" value="${esc(x.n)}" placeholder="${x.neg ? 'Вычет' : 'Премия, переработка'}" aria-label="Название">
            <span class="inp-unit"><input data-f="a" inputmode="decimal" value="${esc(x.a)}" placeholder="0" aria-label="Сумма"><i>₸</i></span>
            <button class="x" data-delx aria-label="Удалить">×</button></div>`).join('');
        };
        const update = () => {
          const t = typeById(sel);
          const c = calc();
          if (c && w) setWorkFoot(root, { ...c, key: S.days[k] && S.days[k].t === sel ? k : null });
          // автоматические надбавки этого дня
          const rows = [];
          if (c && c.base) {
            for (const b of S.settings.bonuses) if (b.kind === 'pct' && num(b.value) && bonusOn(b, k)) rows.push(`<div class="row"><span>${esc(b.name)}<small>${fmtH(num(b.value))}% от ставки</small></span><b>+${fmtMoney(c.base * num(b.value) / 100)}</b></div>`);
            if (c.nightPay) rows.push(`<div class="row"><span>Ночные +${fmtH(num(S.settings.nightPct))}%<small>${fmtH(c.night)} ч</small></span><b>+${fmtMoney(c.nightPay)}</b></div>`);
          }
          const auto = root.querySelector('#d-auto');
          auto.innerHTML = rows.join('');
          auto.hidden = !rows.length;
          root.querySelector('#d-holsub').textContent = holOn
            ? (c && c.hol ? `×${fmtH(num(S.settings.holidayMult))} · +${fmtMoney(c.hol)}` : `×${fmtH(num(S.settings.holidayMult))}`)
            : `оплата ×${fmtH(num(S.settings.holidayMult))}, если день праздничный`;
          root.querySelector('#f-h').textContent = c && t.work ? `${fmtH(c.hours)} ч` : '—';
          root.querySelector('#f-sum').textContent = fmtMoney(c ? c.total : 0);
          // действия
          const ov = t && t.work && w ? overridesFrom(t, w) : {};
          const acts = [];
          if (Object.keys(ov).length) acts.push(`<button class="btn soft" id="d-apply">Сделать так для всех «${esc(t.name)}»</button>`);
          if (e0) acts.push(`<button class="btn ghost" id="d-clear">Очистить день</button>`);
          root.querySelector('#d-actions').innerHTML = acts.join('');
        };

        root.querySelector('#d-types').addEventListener('click', ev => {
          const b = ev.target.closest('[data-t]');
          if (!b) return;
          sel = b.dataset.t || null;
          renderTypes(); renderWork(); update();
        });
        root.querySelector('#d-hol').addEventListener('change', ev => { holOn = ev.target.checked; update(); });
        // Вывод аванса: сколько заберёт вывод в этот день (после 22:05)
        let wdOn = !!(S.wd && S.wd[k]);
        const wdSub = () => {
          const g = root.querySelector('#d-wdgroup');
          g.hidden = !(num(S.settings.advancePct) > 0);
          if (g.hidden) return;
          const x = advancePlan(k).byWd[k];
          root.querySelector('#d-wdsub').textContent = x && x.amount
            ? `${wdOn ? 'придёт' : 'можно вывести'} ${fmtMoney(x.amount)} за ${x.shifts.length} ${plural(x.shifts.length, ['смену', 'смены', 'смен'])} · после\u00a022:05`
            : 'к этому дню новых авансов нет';
        };
        root.querySelector('#d-wd').addEventListener('change', ev => { wdOn = ev.target.checked; wdSub(); });
        wdSub();
        root.querySelector('#d-note').addEventListener('input', ev => { note = ev.target.value; });
        const xbox = root.querySelector('#d-xs');
        xbox.addEventListener('input', ev => {
          const row = ev.target.closest('.xrow'); if (!row) return;
          xs[+row.dataset.i][ev.target.dataset.f] = ev.target.value;
          update();
        });
        xbox.addEventListener('click', ev => {
          const b = ev.target.closest('button'); if (!b) return;
          const i = +b.closest('.xrow').dataset.i;
          if ('delx' in b.dataset) xs.splice(i, 1);
          else if ('sign' in b.dataset) xs[i].neg = !xs[i].neg;
          renderXs(); update();
        });
        root.querySelector('#d-addx').onclick = () => {
          xs.push({ n: '', a: '', neg: false });
          renderXs(); update();
          const ins = xbox.querySelectorAll('.xrow:last-child input');
          if (ins[0]) ins[0].focus();
        };
        root.querySelector('#d-actions').addEventListener('click', async ev => {
          const b = ev.target.closest('button'); if (!b) return;
          if (b.id === 'd-clear') { pushUndo(); delete S.days[k]; save(); render(); api.close(); return; }
          if (b.id === 'd-apply') {
            const t = typeById(sel);
            if (!await ask(`Записать время, перерывы и ставку в вид смены «${t.name}»? Так станет у всех таких смен, кроме дней, которые вы меняли отдельно.`, 'Записать', false)) return;
            applyToType(t, w, false);
            w.rateDefault = typeRate(t); if (num(w.rate) === w.rateDefault) w.rate = '';
            save(); render(); renderWork(); update();
            toast(`Вид смены «${t.name}» обновлён`);
          }
        });
        root.querySelector('#d-save').onclick = async ev => {
          await doneBtn(ev.currentTarget);
          pushUndo();
          const out = entry();
          if (out) { S.days[k] = out; popKeys.set(k, 120); } else delete S.days[k];
          if (holOverride() === undefined) delete S.hol[k]; else S.hol[k] = holOverride();
          S.wd = S.wd || {};
          if (wdOn) S.wd[k] = true; else delete S.wd[k];
          save(); render(); api.close();
        };
        renderTypes(); renderWork(); renderXs(); update();
      },
    });
  }

  /* ---------- Автозаполнение ---------- */
  const PRESETS = [
    { id: '2/2', label: '2/2', seq: ['W', 'W', null, null] },
    { id: '1/3', label: 'Сутки через трое', seq: ['W', null, null, null] },
    { id: '1/2', label: '1/2', seq: ['W', null, null] },
    { id: '3/3', label: '3/3', seq: ['W', 'W', 'W', null, null, null] },
    { id: '5/2', label: '5/2', seq: ['W', 'W', 'W', 'W', 'W', null, null] },
    { id: 'dn', label: 'День, ночь, 2 выходных', seq: ['d', 'n', null, null], needs: ['d', 'n'] },
    { id: 'custom', label: 'Свой', seq: null },
  ];

  function openAutofill() {
    const wt = workTypes();
    const st = {
      preset: '2/2',
      work: (wt.find(t => t.id === 's') || wt[0] || {}).id,
      custom: [],
      start: keyOf(view.y, view.m, 1),
      until: S.settings.fillUntil || 'month', // запоминаем последний выбор
      overwrite: true,
    };
    const presets = PRESETS.filter(p => !p.needs || p.needs.every(typeById));

    const seq = () => {
      if (st.preset === 'custom') return st.custom;
      const p = presets.find(x => x.id === st.preset);
      return p.seq.map(x => x === 'W' ? st.work : x);
    };
    // «+N месяцев» — ровно N месяцев от первого дня: с 13 ноября на 3 месяца — по 12 февраля
    const endKey = () => {
      const s = parseKey(st.start);
      if (st.until === 'date') return st.endDate && st.endDate >= st.start ? st.endDate : st.start;
      if (st.until === 'month') return keyOfDate(new Date(s.getFullYear(), s.getMonth() + 1, 0));
      if (st.until === 'year') return keyOfDate(new Date(s.getFullYear(), 12, 0));
      const n = { '1m': 1, '3m': 3, '6m': 6, '12m': 12 }[st.until];
      const r = new Date(s.getFullYear(), s.getMonth() + n, 1);
      r.setDate(Math.min(s.getDate(), new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate()));
      r.setDate(r.getDate() - 1);
      return keyOfDate(r);
    };
    const fmtDay = k => { const d = parseKey(k); return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]} ${d.getFullYear()}`; };
    const plan = () => {
      const q = seq();
      const out = { set: {}, del: [], count: 0 };
      if (!q.length || !q.some(Boolean)) return out;
      const d = parseKey(st.start), end = parseKey(endKey());
      for (let i = 0; d <= end; i++, d.setDate(d.getDate() + 1)) {
        const k = keyOfDate(d), tid = q[i % q.length], cur = S.days[k];
        if (!st.overwrite && cur) continue;
        if (tid) { out.set[k] = cur && cur.note ? { t: tid, note: cur.note } : { t: tid }; if (typeById(tid).work) out.count++; }
        else if (cur) out.del.push(k);
      }
      return out;
    };

    openSheet(`${head('Заполнить по графику')}
      <h3>График</h3><div class="chips" id="a-presets"></div>
      <div id="a-work"></div>
      <h3>Цикл</h3><div class="seq" id="a-seq"></div>
      <div id="a-builder"></div>
      <div class="group">
        <label class="line"><span>Первый день цикла<small>с него начнётся график</small></span><input type="date" id="a-start" class="date"></label>
        <div class="line"><span>Заполнить<small id="a-endtxt"></small></span>
          <select id="a-until" class="sel">
            <option value="month">до конца месяца</option><option value="1m">на 1 месяц</option><option value="3m">на 3 месяца</option>
            <option value="6m">на 6 месяцев</option><option value="12m">на 12 месяцев</option><option value="year">до конца года</option>
            <option value="date">до даты…</option>
          </select></div>
        <label class="line" id="a-dateline" hidden><span>Последний день</span><input type="date" id="a-end" class="date"></label>
        <label class="line"><span>Заменять отмеченные дни<small>иначе заполнятся только пустые</small></span><span class="toggle"><input type="checkbox" switch id="a-over" checked><i></i></span></label>
      </div>
      <button class="btn primary" id="a-go">Заполнить</button>
      <button class="btn ghost danger-text" id="a-clear">Очистить ${MONTHS[view.m].toLowerCase()}</button>`, {
      onMount(api) {
        const root = api.el;
        const startI = root.querySelector('#a-start');
        startI.value = st.start;
        const sel = root.querySelector('#a-until');
        sel.value = st.until;
        const draw = () => {
          root.querySelector('#a-presets').innerHTML = presets.map(p =>
            `<button class="chip${st.preset === p.id ? ' on' : ''}" data-p="${p.id}" style="padding-left:12px">${esc(p.label)}</button>`).join('');
          const usesW = st.preset !== 'custom' && presets.find(p => p.id === st.preset).seq.includes('W');
          root.querySelector('#a-work').innerHTML = usesW && wt.length > 1 ? `<div class="stack"><h3>Смена</h3><div class="chips">${wt.map(t =>
            `<button class="chip${st.work === t.id ? ' on' : ''}" data-w="${esc(t.id)}">${swatch(t)}${esc(t.name)} · ${timeOf(t) || fmtH(num(t.hours)) + ' ч'}</button>`).join('')}</div></div>` : '';
          const q = seq();
          root.querySelector('#a-seq').innerHTML = q.length ? q.map(id => {
            const t = typeById(id);
            return t ? `<span style="--c:${esc(t.color)}">${esc(t.code)}</span>` : '<span class="rest">—</span>';
          }).join('') : '<span class="ph">Добавьте дни цикла кнопками ниже</span>';
          root.querySelector('#a-builder').innerHTML = st.preset === 'custom' ? `<div class="chips">${S.types.map(t =>
            `<button class="chip" data-add="${esc(t.id)}">${swatch(t)}+</button>`).join('')}
            <button class="chip" data-add=""><span class="sw" style="--c:var(--muted)">—</span>+ выходной</button>
            <button class="chip" data-back style="padding-left:12px">⌫</button></div>` : '';
          const pl = plan();
          const go = root.querySelector('#a-go');
          const n = pl.count;
          go.textContent = n ? `Заполнить: ${n} ${plural(n, ['смена', 'смены', 'смен'])}` : 'Заполнить';
          go.disabled = !Object.keys(pl.set).length && !pl.del.length;
          root.querySelector('#a-endtxt').textContent = `с ${fmtDay(st.start)} по ${fmtDay(endKey())}`;
          root.querySelector('#a-dateline').hidden = st.until !== 'date';
        };
        root.addEventListener('click', ev => {
          const b = ev.target.closest('button');
          if (!b) return;
          if (b.dataset.p) st.preset = b.dataset.p;
          else if (b.dataset.w) st.work = b.dataset.w;
          else if ('add' in b.dataset) { if (st.custom.length < 31) st.custom.push(b.dataset.add || null); }
          else if ('back' in b.dataset) st.custom.pop();
          else return;
          draw();
        });
        startI.addEventListener('change', () => { if (startI.value) { st.start = startI.value; draw(); } });
        sel.addEventListener('change', () => {
          st.until = sel.value;
          if (st.until !== 'date') { S.settings.fillUntil = st.until; save(); }
          if (st.until === 'date' && !st.endDate) { st.endDate = endKey() === st.start ? keyOfDate(new Date(parseKey(st.start).getFullYear(), parseKey(st.start).getMonth() + 1, 0)) : endKey(); }
          root.querySelector('#a-end').value = st.endDate || '';
          draw();
        });
        root.querySelector('#a-end').addEventListener('change', ev => { if (ev.target.value) { st.endDate = ev.target.value; draw(); } });
        root.querySelector('#a-over').addEventListener('change', ev => { st.overwrite = ev.target.checked; draw(); });
        root.querySelector('#a-go').onclick = async ev => {
          await doneBtn(ev.currentTarget);
          Sound.cascade(plan().count);
          const pl = plan();
          pushUndo();
          Object.assign(S.days, pl.set);
          Object.keys(pl.set).sort().forEach((k, i) => popKeys.set(k, Math.min(i * 22, 700)));
          pl.del.forEach(k => delete S.days[k]);
          save();
          const s = parseKey(st.start);
          view.y = s.getFullYear(); view.m = s.getMonth();
          render(); api.close();
          toast(`Отмечено: ${pl.count} ${plural(pl.count, ['смена', 'смены', 'смен'])}, по ${fmtDay(endKey()).replace(/ \d{4}$/, '')}`, { label: 'Отменить', fn: undo });
        };
        root.querySelector('#a-clear').onclick = async () => {
          const prefix = `${view.y}-${pad(view.m + 1)}-`;
          const keys = Object.keys(S.days).filter(k => k.startsWith(prefix));
          if (!keys.length) { toast('В этом месяце нечего очищать'); return; }
          if (!await ask(`Стереть все отметки за ${MONTHS[view.m].toLowerCase()}? Это ${keys.length} ${plural(keys.length, ['день', 'дня', 'дней'])}, вернуть можно кнопкой «Отменить».`, 'Стереть')) return;
          pushUndo(); keys.forEach(k => delete S.days[k]); save(); render(); api.close();
          toast('Месяц очищен', { label: 'Отменить', fn: undo });
        };
        draw();
      },
    });
  }

  /* ---------- Настройки ---------- */
  function openSettings() {
    const st = S.settings;
    // Число в настройках — в рамке, чтобы было видно, что его можно поменять; ширина под самое длинное значение
    const inputLine = (key, label, unit, sub = '', ch = 4, id = '') =>
      `<label class="line"${id ? ` id="${id}"` : ''}><span>${label}${sub ? `<small>${sub}</small>` : ''}</span><span class="inp"><input data-s="${key}" inputmode="decimal" style="width:${ch}ch" value="${esc(nf2.format(num(st[key])))}"><i>${unit}</i></span></label>`;
    const toggleLine = (key, label, sub = '') =>
      `<label class="line"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span><span class="toggle"><input type="checkbox" switch data-s="${key}"${st[key] ? ' checked' : ''}><i></i></span></label>`;
    const seg = (key, opts) => `<span class="seg" data-seg="${key}" role="group">${opts.map(([v, l]) => `<button data-v="${v}" class="${st[key] === v ? 'on' : ''}" aria-pressed="${st[key] === v}">${l}</button>`).join('')}</span>`;

    openSheet(`${head('Настройки')}
      <h3>Оплата</h3>
      <div class="group">
        ${inputLine('rate', 'Ставка в час', '₸', '', 5.5)}
        ${inputLine('nightPct', 'Доплата за ночные', '%', 'с 22:00 до 6:00, по ТК РК от 50%', 3)}
        ${toggleLine('holidayOn', 'Праздники оплачиваются выше', 'праздничные дни РК')}
        ${inputLine('holidayMult', 'Коэффициент за праздник', '×', 'по ТК РК не меньше 1,5', 3, 's-holmult')}
        ${toggleLine('ratesNet', 'Ставка — сумма на руки', 'налоги уже вычтены, приложение их не считает')}
        <label class="line"><span>Зарплата приходит<small>за прошлый месяц; отмечено в календаре</small></span><span class="inp"><i>с</i><input data-s="payFrom" inputmode="numeric" style="width:2.6ch" value="${esc(String(st.payFrom ?? 5))}" aria-label="С какого числа"><i>по</i><input data-s="payTo" inputmode="numeric" style="width:2.6ch" value="${esc(String(st.payTo ?? 10))}" aria-label="По какое число"></span></label>
        ${inputLine('advancePct', 'Аванс за смену', '%', 'от оплаты по ставке; доступен на следующий день в 22:00. Дни вывода отмечайте в календаре', 3, 's-advpct')}
      </div>
      <div class="stack" id="s-tax"${st.ratesNet ? ' hidden' : ''}>
      <h3>Удержания</h3>
      <div class="group">
        ${inputLine('opvPct', 'ОПВ', '%', 'пенсионные взносы', 3)}
        ${inputLine('vosmsPct', 'ВОСМС', '%', 'взносы на медстрахование', 3)}
        ${inputLine('ipnPct', 'ИПН', '%', '', 3)}
        ${inputLine('deduction', 'Вычет в месяц', '₸', '30 МРП = 129 750 ₸. 0 — если вычет у другого работодателя', 7)}
        ${toggleLine('showNet', 'Показывать сумму на руки')}
      </div>
      </div>
      <h3>Надбавки и премии</h3>
      <div class="group" id="s-bonuses"></div>
      <h3>Смены</h3>
      <div class="group" id="s-types"></div>
      <h3>Вид</h3>
      <div class="group">
        <div class="line"><span>В клетке дня</span>${seg('cell', [['hours', 'Часы'], ['money', 'Сумма'], ['none', 'Ничего']])}</div>
        <div class="line"><span>Тема</span>${seg('theme', [['system', 'Авто'], ['dark', 'Тёмная'], ['light', 'Светлая']])}</div>
        ${toggleLine('sound', 'Звуки интерфейса', 'тихие; в беззвучном режиме молчат')}
        ${toggleLine('haptics', 'Вибрация', 'лёгкий отклик при отметке и сохранении (iOS 18+)')}
      </div>
      <h3>Резервная копия</h3>
      <div class="group">
        <button class="act" id="s-export">${ICON.save}<span>Сохранить копию<small>${S.settings.lastBackup ? `последняя — ${new Date(S.settings.lastBackup).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}` : 'в «Файлы» или отправить себе'}</small></span></button>
        <button class="act" id="s-copy">${ICON.copy}<span>Скопировать текстом<small>чтобы вставить в заметки</small></span></button>
        <button class="act" id="s-import">${ICON.load}<span>Восстановить из файла</span></button>
        <button class="act" id="s-paste">${ICON.paste}<span>Восстановить из текста</span></button>
      </div>
      <p class="hint">Отметки хранятся только на этом телефоне. Если удалить приложение с экрана «Домой», они пропадут.</p>
      <input type="file" id="s-file" accept=".json,application/json" hidden>
      <h3${navigator.serviceWorker && navigator.serviceWorker.controller ? '' : ' hidden'}>Приложение</h3>
      <div class="group"${navigator.serviceWorker && navigator.serviceWorker.controller ? '' : ' hidden'}>
        <div class="line"><span>Версия ${APP_VERSION}<small>обновления приходят сами при запуске с интернетом</small></span><button class="pill" id="s-update">Проверить</button></div>
      </div>
      <button class="btn ghost danger-text" id="s-reset">Удалить все данные</button>`, {
      onMount(api) {
        const root = api.el;
        const changed = () => { save(); render(); };
        const syncDeps = () => {
          root.querySelector('#s-tax').hidden = !!st.ratesNet;
          root.querySelector('#s-holmult').hidden = !st.holidayOn;
        };
        syncDeps();
        // после ввода показываем число красиво: «1 170», «1,5»
        root.querySelectorAll('.inp input').forEach(i => i.addEventListener('blur', () => { i.value = nf2.format(num(i.value)); }));

        root.querySelectorAll('input[data-s]').forEach(i => {
          i.addEventListener(i.type === 'checkbox' ? 'change' : 'input', () => {
            st[i.dataset.s] = i.type === 'checkbox' ? i.checked : num(i.value);
            syncDeps();
            changed();
          });
        });
        root.querySelectorAll('[data-seg]').forEach(s => s.addEventListener('click', ev => {
          const b = ev.target.closest('button'); if (!b) return;
          st[s.dataset.seg] = b.dataset.v;
          s.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
          if (s.dataset.seg === 'theme') applyTheme();
          changed();
        }));

        const drawBonuses = () => {
          const m = monthCalc(view.y, view.m);
          root.querySelector('#s-bonuses').innerHTML = st.bonuses.map(b => {
            const amt = (m.bonuses.find(x => x.id === b.id) || {}).amount || 0;
            return `<button class="typerow" data-bonus="${esc(b.id)}">
              <span class="chip-sw"><span class="sw" style="--c:var(--good)">${b.kind === 'pct' ? '%' : '₸'}</span></span>
              <span><b>${esc(b.name || 'Без названия')}</b><small>${b.kind === 'pct' ? `${fmtH(num(b.value))}% от ставки` : `${fmtMoney(num(b.value))} в месяц`}${bonusPeriod(b) ? ` · ${bonusPeriod(b)}` : ''}${amt ? ` · за ${MONTHS[view.m].toLowerCase()} ${fmtMoney(amt)}` : ''}</small></span>
              <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>
            </button>`;
          }).join('') + '<button class="addline" data-bonus="">+ Добавить надбавку или премию</button>';
        };
        root.querySelector('#s-bonuses').addEventListener('click', ev => {
          const b = ev.target.closest('[data-bonus]'); if (!b) return;
          openBonus(b.dataset.bonus || null, () => { drawBonuses(); changed(); });
        });

        const drawTypes = () => {
          root.querySelector('#s-types').innerHTML = S.types.map(t => `
            <button class="typerow" data-type="${esc(t.id)}">
              <span class="chip-sw">${swatch(t)}</span>
              <span><b>${esc(t.name)}</b><small>${t.work ? `${timeOf(t) ? timeOf(t) + ' · ' : ''}${fmtH(num(t.hours))} ч${num(t.brk) ? `, ${fmtH(num(t.brk))} ч без оплаты` : ''}${num(t.night) ? `, ночных ${fmtH(num(t.night))}` : ''}${num(t.rate) ? ` · ${fmtMoney(t.rate)}/ч` : ''}` : 'без оплаты'}</small></span>
              <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>
            </button>`).join('') + '<button class="addline" data-type="">+ Новый вид смены</button>';
        };
        root.querySelector('#s-types').addEventListener('click', ev => {
          const b = ev.target.closest('[data-type]'); if (!b) return;
          openType(b.dataset.type || null, () => { drawTypes(); changed(); });
        });

        root.querySelector('#s-export').onclick = exportFile;
        root.querySelector('#s-copy').onclick = async () => {
          const txt = JSON.stringify(S);
          try { await navigator.clipboard.writeText(txt); markBackup(); toast('Копия в буфере обмена. Вставьте её в заметки'); }
          catch (e) { showText(txt); }
        };
        const file = root.querySelector('#s-file');
        root.querySelector('#s-import').onclick = () => file.click();
        file.addEventListener('change', async () => {
          const f = file.files[0]; if (!f) return;
          importText(await f.text(), api);
          file.value = '';
        });
        root.querySelector('#s-paste').onclick = () => pasteImport(api);
        root.querySelector('#s-update').onclick = async ev => {
          const b = ev.currentTarget;
          b.disabled = true; b.textContent = 'Проверяю…';
          const v = await remoteVersion();
          b.disabled = false; b.textContent = 'Проверить';
          if (v == null) toast('Не удалось проверить. Нужен интернет');
          else if (+v > +APP_VERSION) forceUpdate();
          else toast('Установлена последняя версия');
        };
        root.querySelector('#s-reset').onclick = async () => {
          if (!await ask('Удалить все смены и настройки на этом телефоне? Это нельзя отменить.', 'Удалить всё')) return;
          S = defaults(); undoStack.length = 0; $('#undo-btn').hidden = true; paint = null; applyTheme();
          save(); render(); api.close(); toast('Данные удалены');
        };

        drawBonuses(); drawTypes();
      },
    });
  }

  function openBonus(id, done) {
    const st = S.settings;
    const isNew = !id;
    const b = isNew ? { id: uid(), name: '', kind: 'pct', value: '' } : { ...st.bonuses.find(x => x.id === id) };
    openSheet(`${head(isNew ? 'Новая надбавка' : esc(b.name || 'Надбавка'))}
      <label class="field">Название<input id="b-name" value="${esc(b.name)}" placeholder="Надбавка за сменный график"></label>
      <div class="field">Как считается
        <span class="seg wide" id="b-kind"><button data-k="pct">% от ставки</button><button data-k="fixed">Сумма в месяц</button></span></div>
      <label class="field"><span id="b-vlabel"></span><span class="inp-unit"><input id="b-value" inputmode="decimal" value="${esc(b.value === '' ? '' : nf2.format(num(b.value)))}" placeholder="0"><i id="b-unit"></i></span></label>
      <div class="fields2">
        <label class="field">Действует с<input type="date" id="b-from" value="${esc(b.from || '')}"></label>
        <label class="field">по<input type="date" id="b-to" value="${esc(b.to || '')}"></label>
      </div>
      <p class="hint">Даты можно не указывать — тогда надбавка действует всегда.</p>
      <div class="day-total" id="b-preview"></div>
      <div class="row-btns">${isNew ? '' : '<button class="btn danger" id="b-del">Удалить</button>'}<button class="btn primary" id="b-save">Сохранить</button></div>`, {
      onMount(api) {
        const r = api.el;
        const sync = () => {
          r.querySelectorAll('#b-kind button').forEach(x => x.classList.toggle('on', x.dataset.k === b.kind));
          r.querySelector('#b-vlabel').textContent = b.kind === 'pct' ? 'Процент от оплаты по ставке' : 'Сумма за месяц (если в месяце есть смены)';
          r.querySelector('#b-unit').textContent = b.kind === 'pct' ? '%' : '₸';
          // предпросмотр: ближайший месяц, где надбавка уже действует (начиная с открытого)
          let y = view.y, m = view.m;
          for (let i = 0; i < 24 && !bonusInMonth(b, y, m); i++) { m++; if (m > 11) { m = 0; y++; } }
          const prefix = `${y}-${pad(m + 1)}-`;
          let base = 0, shifts = 0;
          for (const [k, e] of Object.entries(S.days)) {
            if (!k.startsWith(prefix)) continue;
            const c = dayCalc(k, e); if (!c || !c.t.work) continue;
            shifts++; if (bonusOn(b, k)) base += c.base;
          }
          const amt = b.kind === 'pct' ? base * num(b.value) / 100 : (shifts && bonusInMonth(b, y, m) ? num(b.value) : 0);
          r.querySelector('#b-preview').innerHTML = `<span>За ${MONTHS[m].toLowerCase()}${y !== new Date().getFullYear() ? ' ' + y : ''}</span><b>${fmtMoney(amt)}</b>`;
        };
        r.querySelector('#b-kind').addEventListener('click', ev => { const x = ev.target.closest('button'); if (!x) return; b.kind = x.dataset.k; sync(); });
        r.querySelector('#b-value').addEventListener('input', ev => { b.value = ev.target.value; sync(); });
        r.querySelector('#b-from').addEventListener('change', ev => { b.from = ev.target.value || undefined; sync(); });
        r.querySelector('#b-to').addEventListener('change', ev => { b.to = ev.target.value || undefined; sync(); });
        r.querySelector('#b-save').onclick = async ev => {
          await doneBtn(ev.currentTarget);
          b.name = r.querySelector('#b-name').value.trim() || (b.kind === 'pct' ? 'Надбавка' : 'Премия');
          b.value = num(b.value);
          if (!b.from) delete b.from;
          if (!b.to) delete b.to;
          if (b.from && b.to && b.to < b.from) [b.from, b.to] = [b.to, b.from];
          const i = st.bonuses.findIndex(x => x.id === b.id);
          if (i < 0) st.bonuses.push(b); else st.bonuses[i] = b;
          api.close(); done();
        };
        const del = r.querySelector('#b-del');
        if (del) del.onclick = async () => {
          if (!await ask(`Удалить «${b.name}»?`)) return;
          st.bonuses = st.bonuses.filter(x => x.id !== b.id);
          api.close(); done();
        };
        sync();
        if (isNew) setTimeout(() => r.querySelector('#b-name').focus(), 300);
      },
    });
  }

  function openType(id, done) {
    const isNew = !id;
    const t = isNew
      ? { id: uid(), code: '', name: '', start: '08:00', end: '20:00', breaks: [], hours: 12, brk: 0, night: 0, color: COLORS[S.types.length % COLORS.length], work: true }
      : JSON.parse(JSON.stringify(typeById(id)));
    const w = workState(t, null);
    w.rate = num(t.rate) > 0 ? fmtNum(t.rate) : '';
    w.rateDefault = num(S.settings.rate);
    openSheet(`${head(isNew ? 'Новый вид смены' : esc(t.name))}
      <div class="fields2">
        <label class="field">Название<input id="t-name" value="${esc(t.name)}" placeholder="Смена"></label>
        <label class="field">Код в клетке<input id="t-code" value="${esc(t.code)}" maxlength="3" placeholder="С"></label>
      </div>
      <div class="group">
        <label class="line"><span>Рабочая смена<small>выключите для отпуска, больничного</small></span><span class="toggle"><input type="checkbox" switch id="t-work"${t.work ? ' checked' : ''}><i></i></span></label>
      </div>
      <div id="t-workfields" class="stack gap14">${workCardHtml(w, 'Своя ставка в час (пусто — как в настройках)')}
        <div class="group">
          <label class="line"><span>Ухожу с поста<small>для себя; оплата — по времени смены</small></span><input type="time" id="t-leave" value="${esc(t.leave || '')}"></label>
          <label class="line"><span>На сборы до газели<small>после ухода с поста</small></span><span class="inp"><input id="t-prep" inputmode="numeric" style="width:3ch" value="${esc(String(t.prep ?? ''))}" placeholder="0"><i>мин</i></span></label>
        </div>
      </div>
      <h3>Цвет</h3>
      <div class="colors" id="t-colors">${COLORS.map(c => `<button style="--c:${c}" data-c="${c}" class="${t.color === c ? 'on' : ''}" aria-label="Цвет: ${COLOR_NAMES[c] || c}" aria-pressed="${t.color === c}"></button>`).join('')}</div>
      <div class="row-btns">${isNew ? '' : '<button class="btn danger" id="t-del">Удалить</button>'}<button class="btn primary" id="t-save">Сохранить</button></div>`, {
      onMount(api) {
        const r = api.el;
        const wf = r.querySelector('#t-workfields');
        const work = r.querySelector('#t-work');
        const foot = () => {
          const sp = workSpan(w);
          const rate = String(w.rate).trim() !== '' ? num(w.rate) : w.rateDefault;
          const hours = Math.max(0, sp.length - sp.brk);
          setWorkFoot(r, { hours, night: Math.min(sp.night, hours), rate, base: hours * rate });
        };
        bindWorkCard(wf, w, foot); foot();
        const sync = () => { wf.hidden = !work.checked; };
        work.addEventListener('change', sync); sync();
        r.querySelector('#t-colors').addEventListener('click', ev => {
          const b = ev.target.closest('[data-c]'); if (!b) return;
          t.color = b.dataset.c;
          r.querySelectorAll('#t-colors button').forEach(x => x.classList.toggle('on', x === b));
        });
        r.querySelector('#t-save').onclick = async ev => {
          await doneBtn(ev.currentTarget);
          t.name = r.querySelector('#t-name').value.trim() || 'Смена';
          t.code = (r.querySelector('#t-code').value.trim() || t.name.slice(0, 1)).toUpperCase().slice(0, 3);
          t.work = work.checked;
          if (t.work) applyToType(t, w, true);
          const lv = r.querySelector('#t-leave').value, pr = num(r.querySelector('#t-prep').value);
          if (lv) t.leave = lv; else delete t.leave;
          if (pr > 0) t.prep = pr; else delete t.prep;
          if (isNew) S.types.push(t); else S.types[S.types.findIndex(x => x.id === t.id)] = t;
          api.close(); done();
        };
        const del = r.querySelector('#t-del');
        if (del) del.onclick = async () => {
          if (S.types.length < 2) { toast('Нужен хотя бы один вид смены'); return; }
          const used = Object.keys(S.days).filter(k => S.days[k].t === t.id);
          const ok = await ask(used.length ? `Удалить «${t.name}»? Удалятся и ${used.length} ${plural(used.length, ['отметка', 'отметки', 'отметок'])} этого вида.` : `Удалить «${t.name}»?`);
          if (!ok) return;
          pushUndo();
          used.forEach(k => delete S.days[k]);
          S.types = S.types.filter(x => x.id !== t.id);
          if (paint === t.id) paint = null;
          api.close(); done();
        };
      },
    });
  }

  /* ---------- Резервная копия ---------- */
  async function exportFile() {
    const name = `smena-${todayKey()}.json`;
    const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
    try {
      const f = new File([blob], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: 'Смена — копия' }); markBackup(); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      markBackup();
      toast('Файл сохранён');
    } catch (e) { showText(JSON.stringify(S)); }
  }
  function showText(txt) {
    openSheet(`${head('Текст копии')}<p class="hint">Выделите и скопируйте весь текст, сохраните в заметках или отправьте себе.</p>
      <label class="field"><textarea class="mono" rows="8" readonly>${esc(txt)}</textarea></label>`, {
      onMount(api) { const ta = api.el.querySelector('textarea'); setTimeout(() => { ta.focus(); ta.select(); }, 300); },
    });
  }
  function pasteImport(parent) {
    openSheet(`${head('Вставить копию')}<label class="field">Текст резервной копии<textarea class="mono" rows="8" id="p-txt" placeholder='{"v":1,...}'></textarea></label>
      <button class="btn primary" id="p-go">Загрузить</button>`, {
      onMount(api) { api.el.querySelector('#p-go').onclick = async () => { if (await importText(api.el.querySelector('#p-txt').value, parent)) api.close(); }; },
    });
  }
  async function importText(txt, parent) {
    let data;
    try { data = normalize(JSON.parse(txt)); } catch (e) { toast('Не получилось прочитать копию. Проверьте, что текст скопирован целиком'); return false; }
    const n = Object.keys(data.days).length;
    if (!await ask(`Заменить данные на этом телефоне копией? В копии ${n} ${plural(n, ['отметка', 'отметки', 'отметок'])}.`, 'Заменить', false)) return false;
    const before = JSON.stringify(S);
    S = data; paint = null; undoStack.length = 0; $('#undo-btn').hidden = true; applyTheme();
    save(); render();
    parent && parent.close();
    toast(`Загружено: ${n} ${plural(n, ['отметка', 'отметки', 'отметок'])}`, { label: 'Вернуть как было', fn: () => { S = normalize(JSON.parse(before)); applyTheme(); save(); render(); toast('Данные возвращены'); } });
    return true;
  }

  /* ---------- Обновления ---------- */
  // Читает номер версии из свежего app.js на сервере, мимо всех кэшей
  async function remoteVersion() {
    try {
      const res = await fetch(`app.js?check=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return null;
      const m = /APP_VERSION = '(\d+)'/.exec(await res.text());
      return m ? m[1] : null;
    } catch (e) { return null; }
  }
  // Данные лежат в localStorage — чистим только кэш файлов приложения
  async function forceUpdate() {
    toast('Обновляю…');
    try { if (window.caches) await Promise.all((await caches.keys()).map(k => caches.delete(k))); } catch (e) { /* не важно */ }
    try {
      const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
      if (reg) await reg.update();
    } catch (e) { /* не важно */ }
    location.reload();
  }
  let lastCheck = 0;
  async function checkUpdate() {
    if (!navigator.onLine || Date.now() - lastCheck < 60000) return;
    lastCheck = Date.now();
    const v = await remoteVersion();
    if (v && +v > +APP_VERSION) toast(`Вышла новая версия ${v}`, { label: 'Обновить', fn: forceUpdate });
  }

  /* ---------- Надёжность ---------- */
  // Просим систему не удалять данные приложения при нехватке места
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* нет API */ }
  // Сообщаем о проблемах с данными после заставки
  setTimeout(() => {
    if (loadNote === 'restored') toast('Данные восстановлены из запасной копии');
    else if (loadNote === 'broken') toast('Сохранённые данные повреждены. Восстановите их из резервной копии в настройках');
    else if (loadNote === 'nostorage') toast('Нет доступа к памяти телефона: изменения не сохранятся');
  }, 2200);
  // Неожиданная ошибка — сказать один раз, без потери данных
  let errShown = false;
  window.addEventListener('error', e => {
    if (errShown || !e.filename || !/app\.js/.test(e.filename)) return;
    errShown = true; toast('Что-то пошло не так. Перезапустите приложение — данные сохранены');
  });

  /* ---------- Старт ---------- */
  applyTheme();
  render();
  // Заставка: держим, пока грузится шрифт (не дольше 2,2 с), но не меньше 1,4 с, чтобы анимация доиграла
  (function splash() {
    const el = $('#splash');
    const root = document.documentElement;
    if (!el) { root.classList.remove('splashing'); return; }
    const t0 = performance.now(), minShow = reduced() ? 300 : 1400;
    const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.race([fontsReady, sleep(2200)])
      .then(() => sleep(Math.max(0, minShow - (performance.now() - t0))))
      .then(() => {
        el.classList.add('out');
        root.classList.remove('splashing');
        // после заставки суммы досчитываются у пользователя на глазах
        shown.gross = 0; shown.hours = 0; shown.shifts = 0; shown.bar = 0;
        renderSummary();
        setTimeout(() => el.remove(), 700);
      });
  })();
  window.addEventListener('focus', () => renderSummary());
  setInterval(renderNext, 60000);
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
    setTimeout(checkUpdate, 2600); // после заставки, чтобы сообщение было видно
    // На iPhone приложение часто не перезапускается, а возвращается из фона
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') { renderSummary(); renderGrid(); renderNext(); checkUpdate(); }
    });
  }
})();
