'use strict';
(() => {
  const KEY = 'smena.v1';
  const APP_VERSION = '9'; // увеличивать при каждом обновлении (и VERSION в sw.js)
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const MONTHS_DAT = ['январю', 'февралю', 'марту', 'апрелю', 'маю', 'июню', 'июлю', 'августу', 'сентябрю', 'октябрю', 'ноябрю', 'декабрю'];
  const MONTHS_PREP = ['январе', 'феврале', 'марте', 'апреле', 'мае', 'июне', 'июле', 'августе', 'сентябре', 'октябре', 'ноябре', 'декабре'];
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
  const COLORS = ['#3fbf9f', '#5aa2f0', '#8f7cf0', '#e9a23b', '#e46a6a', '#d97ac0', '#7fb85a', '#9aa5b4'];

  const uid = () => Math.random().toString(36).slice(2, 9);
  const pad = n => String(n).padStart(2, '0');
  const keyOf = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
  const keyOfDate = dt => keyOf(dt.getFullYear(), dt.getMonth(), dt.getDate());
  const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const todayKey = () => keyOfDate(new Date());
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.').replace(/\s/g, '')); return Number.isFinite(n) ? n : 0; };
  const nf2 = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
  const nf0 = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
  const fmtH = n => nf2.format(n);
  const fmtMoney = n => nf0.format(Math.round(n)) + ' ₸';
  const fmtK = n => n >= 1000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace('.', ',').replace(/,0$/, '') + 'к' : String(Math.round(n));
  const plural = (n, f) => { const a = Math.abs(n) % 100, b = a % 10; return f[a > 10 && a < 20 ? 2 : b === 1 ? 0 : b >= 2 && b <= 4 ? 1 : 2]; };
  // Время смены «ЧЧ:ММ»: длительность и ночные часы (22:00–06:00)
  const mins = v => { const m = /^(\d{1,2}):(\d{2})$/.exec(v || ''); return m ? +m[1] * 60 + +m[2] : null; };
  function spanOf(start, end) {
    const a = mins(start), b = mins(end);
    if (a == null || b == null) return null;
    const len = ((b - a + 1440) % 1440) || 1440;
    let night = 0;
    for (let i = 0; i < len; i++) { const t = (a + i) % 1440; if (t >= 1320 || t < 360) night++; }
    return { hours: len / 60, night: night / 60 };
  }
  const timeOf = t => t.start && t.end ? `${t.start}–${t.end}` : '';
  const holidayName = k => {
    const o = S.hol && S.hol[k];
    if (o === false) return null;
    return HOLIDAYS_DATED[k] || HOLIDAYS[k.slice(5)] || (o ? 'Праздничный день' : null);
  };

  /* ---------- Данные ---------- */
  function defaults() {
    return {
      v: 5,
      settings: {
        rate: 1170, nightPct: 0, holidayOn: true, holidayMult: 1.5,
        ratesNet: true, opvPct: 10, vosmsPct: 2, ipnPct: 10, deduction: 129750, showNet: true,
        cell: 'hours', theme: 'system',
        bonuses: [{ id: uid(), name: 'Надбавка за сменный график', kind: 'pct', value: 10 }],
      },
      types: [
        { id: 's', code: 'С', name: 'Смена', start: '08:00', end: '20:00', hours: 12, brk: 1, night: 0, color: '#3fbf9f', work: true },
        { id: 'd', code: 'Д', name: 'День', start: '08:00', end: '20:00', hours: 12, brk: 1, night: 0, color: '#5aa2f0', work: true },
        { id: 'n', code: 'Н', name: 'Ночь', start: '20:00', end: '08:00', hours: 12, brk: 1, night: 8, color: '#8f7cf0', work: true },
        { id: 'o', code: 'ОТ', name: 'Отпуск', hours: 0, night: 0, color: '#e9a23b', work: false },
        { id: 'b', code: 'Б', name: 'Больничный', hours: 0, night: 0, color: '#e46a6a', work: false },
      ],
      hol: {},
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
    return {
      v: 5,
      settings,
      hol: d.hol && typeof d.hol === 'object' ? d.hol : {},
      types,
      days: d.days && typeof d.days === 'object' ? d.days : {},
    };
  }
  function load() {
    try { const raw = localStorage.getItem(KEY); if (raw) return normalize(JSON.parse(raw)); } catch (e) { /* пусто */ }
    return seed();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* хранилище недоступно */ } }

  let S = load();
  const now = new Date();
  const view = { y: now.getFullYear(), m: now.getMonth() };
  let paint = null;          // id типа, 'erase' или null
  const undoStack = [];

  const typeById = id => S.types.find(t => t.id === id);
  const workTypes = () => S.types.filter(t => t.work);

  function pushUndo() {
    undoStack.push(JSON.stringify(S.days));
    if (undoStack.length > 60) undoStack.shift();
    $('#undo-btn').hidden = false;
  }
  function undo() {
    if (!undoStack.length) return;
    S.days = JSON.parse(undoStack.pop());
    save(); render();
    $('#undo-btn').hidden = !undoStack.length;
  }

  /* ---------- Расчёт ---------- */
  const pctSum = () => S.settings.bonuses.filter(b => b.kind === 'pct').reduce((a, b) => a + num(b.value), 0);

  function dayCalc(key, e) {
    const t = e && typeById(e.t);
    if (!t) return null;
    const st = S.settings;
    const work = !!t.work;
    const length = work ? (e.h != null ? num(e.h) : num(t.hours)) : 0;      // длительность смены
    const brk = work ? Math.min(e.b != null ? num(e.b) : num(t.brk), length) : 0; // перерыв без оплаты
    const hours = length - brk;                                                 // оплачиваемые часы
    const night = work ? Math.min(e.n != null ? num(e.n) : num(t.night), hours) : 0;
    const rate = num(t.rate) > 0 ? num(t.rate) : num(st.rate);
    const base = hours * rate;
    const nightPay = night * rate * num(st.nightPct) / 100;
    const hol = work && st.holidayOn && holidayName(key) ? base * (num(st.holidayMult) - 1) : 0;
    const extra = num(e.x);
    const bonus = base * pctSum() / 100;
    return { t, length, brk, hours, night, base, nightPay, hol, extra, bonus, total: base + nightPay + hol + extra + bonus };
  }

  function monthCalc(y, m, uptoKey) {
    const prefix = `${y}-${pad(m + 1)}-`;
    const r = { hours: 0, night: 0, shifts: 0, base: 0, nightPay: 0, hol: 0, holHours: 0, extra: 0, byType: {} };
    for (const [k, e] of Object.entries(S.days)) {
      if (!k.startsWith(prefix) || (uptoKey && k > uptoKey)) continue;
      const c = dayCalc(k, e);
      if (!c) continue;
      r.byType[c.t.id] = (r.byType[c.t.id] || 0) + 1;
      if (c.t.work) r.shifts++;
      r.hours += c.hours; r.night += c.night; r.base += c.base; r.nightPay += c.nightPay;
      r.hol += c.hol; if (c.hol) r.holHours += c.hours; r.extra += c.extra;
    }
    r.bonuses = S.settings.bonuses.map(b => ({
      ...b, value: num(b.value),
      amount: b.kind === 'pct' ? r.base * num(b.value) / 100 : (r.shifts > 0 ? num(b.value) : 0),
    }));
    r.bonusTotal = r.bonuses.reduce((a, b) => a + b.amount, 0);
    r.gross = r.base + r.nightPay + r.hol + r.extra + r.bonusTotal;
    // Удержания с работника в РК: ОПВ (база до 50 МЗП), ВОСМС (база до 20 МЗП), ИПН после вычетов
    const st = S.settings;
    r.netMode = !!st.ratesNet;
    if (r.netMode) { // ставка уже «на руки» — ничего не вычитаем
      r.opv = r.vosms = r.ipn = r.ipnBase = r.tax = 0;
      r.net = r.gross;
      return r;
    }
    r.opv = Math.min(r.gross, 50 * MZP) * num(st.opvPct) / 100;
    r.vosms = Math.min(r.gross, 20 * MZP) * num(st.vosmsPct) / 100;
    r.ipnBase = Math.max(0, r.gross - r.opv - r.vosms - num(st.deduction));
    r.ipn = r.ipnBase * num(st.ipnPct) / 100;
    r.tax = r.opv + r.vosms + r.ipn;
    r.net = r.gross - r.tax;
    return r;
  }

  /* ---------- Отрисовка ---------- */
  const grid = $('#grid');

  function render() {
    applyTheme();
    renderHeader(); renderGrid(); renderChips(); renderSummary();
  }

  function renderHeader() {
    $('#month-name').textContent = MONTHS[view.m];
    $('#month-year').textContent = view.y;
    const t = new Date();
    $('#today-btn').hidden = t.getFullYear() === view.y && t.getMonth() === view.m;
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
      let inner = `<span class="num">${dt.getDate()}</span>`;
      let label = `${dt.getDate()} ${MONTHS_GEN[dt.getMonth()]}`;
      if (t) {
        cls.push('has');
        const c = dayCalc(k, e);
        let info = '';
        if (S.settings.cell === 'hours' && t.work) info = fmtH(c.hours) + 'ч';
        else if (S.settings.cell === 'money' && c.total > 0) info = fmtK(c.total);
        inner += `<span class="code">${esc(t.code)}</span><span class="info">${info}</span>`;
        label += `, ${t.name}`;
      }
      if (e && e.note) inner += '<span class="dot"></span>';
      html += `<button class="${cls.join(' ')}" data-k="${k}"${t ? ` style="--c:${esc(t.color)}"` : ''} aria-label="${esc(label)}">${inner}</button>`;
    }
    grid.innerHTML = html;
    grid.classList.toggle('painting', !!paint);
  }

  function swatch(t) {
    return `<span class="sw" style="--c:${esc(t.color)}">${esc(t.code)}</span>`;
  }

  function renderChips() {
    const chips = S.types.map(t =>
      `<button class="chip${paint === t.id ? ' on' : ''}" data-paint="${esc(t.id)}">${swatch(t)}${esc(t.name)}</button>`).join('');
    $('#paint-chips').innerHTML = chips +
      `<button class="chip erase${paint === 'erase' ? ' on' : ''}" data-paint="erase"><span class="sw">✕</span>Стереть</button>`;
    fitChips();
    const t = typeById(paint);
    $('#paint-hint').textContent = paint === 'erase' ? 'Касайтесь дней, чтобы стереть. Можно вести пальцем'
      : t ? `Касайтесь дней — «${t.name}». Можно вести пальцем`
      : 'Нажмите на день или выберите смену и отмечайте касанием';
  }

  // Строка смен прокручивается, но на экране только целые кнопки:
  // сколько кнопок влезает целиком — столько растягиваем на всю ширину строки
  function fitChips() {
    const row = $('#paint-chips');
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
  window.addEventListener('resize', () => fitChips());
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

    let progress = '';
    if (isCur && r.gross > 0) {
      const done = monthCalc(y, m, todayKey()).gross;
      const pct = Math.min(100, Math.round(done / r.gross * 100));
      progress = `<div class="progress"><div class="bar"><i style="width:${pct}%"></i></div>
        <div class="sub"><span>Заработано к сегодняшнему дню</span><b>${fmtMoney(done)}</b></div></div>`;
    }
    $('#income').innerHTML = `
      <span class="eyebrow">${r.netMode ? 'На руки' : 'Начислено'} за ${MONTHS[m].toLowerCase()}</span>
      <div class="big">${nf0.format(Math.round(r.gross))}<small>₸</small></div>
      <div class="sub">
        ${st.showNet && r.tax > 0 ? `<span>на руки <b>${fmtMoney(r.net)}</b></span>` : ''}
        ${diffHtml(r.gross, p.gross, fmtMoney, pm)}
      </div>${progress}`;

    const avg = r.shifts ? r.gross / r.shifts : 0;
    $('#tiles').innerHTML = `
      <div class="tile"><span class="eyebrow">Часы</span><span class="v">${fmtH(r.hours)}</span>${diffHtml(r.hours, p.hours, fmtH, pm).replace(/ к \S+| как в \S+/, '')}</div>
      <div class="tile"><span class="eyebrow">Смены</span><span class="v">${r.shifts}</span>${diffHtml(r.shifts, p.shifts, String, pm).replace(/ к \S+| как в \S+/, '')}</div>
      <div class="tile"><span class="eyebrow">За смену</span><span class="v">${avg ? fmtK(avg) : '—'}${avg ? '<small>₸</small>' : ''}</span><span class="diff eq">в среднем</span></div>`;

    const rows = [];
    if (r.base) rows.push(`<div class="row"><span>По ставке<small>${fmtH(r.hours)} ч оплачено × ${fmtMoney(st.rate)}</small></span><b>${fmtMoney(r.base)}</b></div>`);
    if (r.nightPay) rows.push(`<div class="row"><span>Ночные +${fmtH(num(st.nightPct))}%<small>${fmtH(r.night)} ч</small></span><b>${fmtMoney(r.nightPay)}</b></div>`);
    if (r.hol) rows.push(`<div class="row"><span>Праздничные ×${fmtH(num(st.holidayMult))}<small>${fmtH(r.holHours)} ч в праздники</small></span><b>${fmtMoney(r.hol)}</b></div>`);
    for (const b of r.bonuses) if (b.amount) rows.push(`<div class="row"><span>${esc(b.name)}<small>${b.kind === 'pct' ? `${fmtH(b.value)}% от ставки` : 'в месяц'}</small></span><b>${fmtMoney(b.amount)}</b></div>`);
    if (r.extra) rows.push(`<div class="row"><span>Доплаты за дни</span><b>${fmtMoney(r.extra)}</b></div>`);
    if (rows.length) {
      rows.push(`<div class="row total"><span>${r.netMode ? 'На руки' : 'Начислено'}</span><b>${fmtMoney(r.gross)}</b></div>`);
      if (r.tax > 0) {
        if (r.opv) rows.push(`<div class="row minus"><span>ОПВ ${fmtH(num(st.opvPct))}%<small>пенсионные взносы</small></span><b>−${fmtMoney(r.opv)}</b></div>`);
        if (r.vosms) rows.push(`<div class="row minus"><span>ВОСМС ${fmtH(num(st.vosmsPct))}%<small>медстрахование</small></span><b>−${fmtMoney(r.vosms)}</b></div>`);
        if (num(st.ipnPct)) rows.push(`<div class="row minus"><span>ИПН ${fmtH(num(st.ipnPct))}%<small>${r.ipn ? `с ${fmtMoney(r.ipnBase)} после вычета` : `доход меньше вычета ${fmtMoney(num(st.deduction))}`}</small></span><b>${r.ipn ? '−' : ''}${fmtMoney(r.ipn)}</b></div>`);
        rows.push(`<div class="row total"><span>На руки</span><b>${fmtMoney(r.net)}</b></div>`);
      }
    }
    const used = S.types.filter(tp => r.byType[tp.id]).map(tp =>
      `<span class="chip">${swatch(tp)}${esc(tp.name)} × ${r.byType[tp.id]}</span>`).join('');
    $('#breakdown').innerHTML = `<h2>Расчёт за ${MONTHS[m].toLowerCase()}</h2>` +
      (rows.length ? `<div class="rows">${rows.join('')}</div>` : '<p class="empty">В этом месяце пока нет смен. Отметьте дни в календаре или заполните по графику.</p>') +
      (used ? `<div class="used">${used}</div>` : '');
  }

  function applyTheme() {
    const th = S.settings.theme;
    if (th === 'dark' || th === 'light') document.documentElement.dataset.theme = th;
    else delete document.documentElement.dataset.theme;
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#12161c';
  }

  function goMonth(delta) {
    view.m += delta;
    if (view.m < 0) { view.m = 11; view.y--; }
    if (view.m > 11) { view.m = 0; view.y++; }
    render();
    grid.classList.remove('anim-next', 'anim-prev');
    void grid.offsetWidth;
    grid.classList.add(delta > 0 ? 'anim-next' : 'anim-prev');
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
    paintCell(cell.dataset.k);
    try { grid.setPointerCapture(ev.pointerId); } catch (e) { /* не важно */ }
  });
  grid.addEventListener('pointermove', ev => {
    if (!stroke) return;
    const el = document.elementFromPoint(ev.clientX, ev.clientY);
    const cell = el && el.closest('.cell');
    if (cell && grid.contains(cell)) paintCell(cell.dataset.k);
  });
  const endStroke = () => { if (stroke) { stroke = null; save(); renderSummary(); } };
  grid.addEventListener('pointerup', endStroke);
  grid.addEventListener('pointercancel', endStroke);
  grid.addEventListener('contextmenu', e => e.preventDefault());

  function paintCell(k) {
    if (stroke.seen.has(k)) return;
    stroke.seen.add(k);
    const cur = S.days[k];
    if (stroke.mode === 'erase') delete S.days[k];
    else S.days[k] = cur && cur.note ? { t: paint, note: cur.note } : { t: paint };
    renderGrid();
  }

  grid.addEventListener('click', ev => {
    if (paint || suppressClick) return;
    const cell = ev.target.closest('.cell');
    if (cell) openDay(cell.dataset.k);
  });

  let sx = null, sy = 0;
  grid.addEventListener('touchstart', e => { if (paint) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  grid.addEventListener('touchend', e => {
    if (paint || sx == null) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - sx, dy = t.clientY - sy;
    sx = null;
    if (Math.abs(dx) > 60 && Math.abs(dy) < 50) {
      suppressClick = true; setTimeout(() => { suppressClick = false; }, 400);
      goMonth(dx < 0 ? 1 : -1);
    }
  });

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
  $('#settings-btn').onclick = openSettings;
  $('#autofill-btn').onclick = () => openAutofill();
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
    el.innerHTML = `<span>${esc(msg)}</span>${action ? `<button>${esc(action.label)}</button>` : ''}`;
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
      }, 260);
      opts.onClose && opts.onClose();
    };
    wrap.querySelector('.backdrop').addEventListener('click', close);
    wrap.addEventListener('click', e => { if (e.target.closest('[data-close]')) close(); });
    wrap.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    const api = { el: wrap.querySelector('.sheet'), close };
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

  /* ---------- День ---------- */
  function openDay(k) {
    const e = S.days[k] || null;
    const dt = parseKey(k);
    const hol = holidayName(k);
    let sel = e && typeById(e.t) ? e.t : null;
    const draft = { h: e?.h, b: e?.b, n: e?.n, x: e?.x ?? '', note: e?.note || '' };
    const holDefault = !!(HOLIDAYS_DATED[k] || HOLIDAYS[k.slice(5)]);
    let holOn = !!hol;
    const holOverride = () => holOn === holDefault ? undefined : holOn;

    openSheet(`${head(`${dt.getDate()} ${MONTHS_GEN[dt.getMonth()]}`, `${WD_FULL[(dt.getDay() + 6) % 7]}${hol ? ' · ' + esc(hol) : ''}`)}
      <div class="chips" id="d-types"></div>
      <div class="stack" id="d-fields"></div>
      <div class="group"><label class="line"><span>Праздничный день<small>оплата ×${esc(fmtH(num(S.settings.holidayMult)))}${holDefault ? '' : ' — отметьте, если день объявлен праздником'}</small></span><span class="toggle"><input type="checkbox" id="d-hol"${holOn ? ' checked' : ''}><i></i></span></label></div>
      <div class="row-btns"><button class="btn" id="d-clear"${e ? '' : ' disabled'}>Очистить</button><button class="btn primary" id="d-save">Сохранить</button></div>`, {
      onMount(api) {
        const root = api.el;
        const renderTypes = () => {
          root.querySelector('#d-types').innerHTML =
            S.types.map(t => `<button class="chip${sel === t.id ? ' on' : ''}" data-t="${esc(t.id)}">${swatch(t)}${esc(t.name)}</button>`).join('') +
            `<button class="chip erase${!sel ? ' on' : ''}" data-t=""><span class="sw">—</span>Выходной</button>`;
        };
        const entry = () => {
          const t = typeById(sel);
          if (!t) return null;
          const out = { t: sel };
          if (t.work) {
            if (draft.h != null && String(draft.h).trim() !== '' && num(draft.h) !== num(t.hours)) out.h = num(draft.h);
            if (draft.b != null && String(draft.b).trim() !== '' && num(draft.b) !== num(t.brk)) out.b = num(draft.b);
            if (draft.n != null && String(draft.n).trim() !== '' && num(draft.n) !== num(t.night)) out.n = num(draft.n);
          }
          if (num(draft.x)) out.x = num(draft.x);
          if (draft.note.trim()) out.note = draft.note.trim();
          return out;
        };
        const updTotal = () => {
          const box = root.querySelector('#d-total');
          if (!box) return;
          const keep = S.hol[k];
          if (holOverride() === undefined) delete S.hol[k]; else S.hol[k] = holOverride();
          const c = dayCalc(k, entry());
          if (keep === undefined) delete S.hol[k]; else S.hol[k] = keep;
          box.innerHTML = `<span>За этот день${c && c.t.work ? ` · ${fmtH(c.hours)} ч оплачено` : ''}</span><b>${fmtMoney(c ? c.total : 0)}</b>`;
        };
        const renderFields = () => {
          const t = typeById(sel);
          const f = root.querySelector('#d-fields');
          if (!t) { f.innerHTML = ''; return; }
          f.innerHTML = `
            ${t.work && timeOf(t) ? `<p class="hint">По графику ${timeOf(t)}</p>` : ''}
            ${t.work ? `<div class="fields3">
              <label class="field">Смена, ч<input id="d-h" inputmode="decimal" value="${esc(draft.h ?? t.hours)}"></label>
              <label class="field">Без оплаты<input id="d-b" inputmode="decimal" value="${esc(draft.b ?? (t.brk || 0))}"></label>
              <label class="field">Ночных<input id="d-n" inputmode="decimal" value="${esc(draft.n ?? t.night)}"></label>
            </div>` : ''}
            <label class="field">Разовая доплата, ₸<input id="d-x" inputmode="decimal" placeholder="0" value="${esc(draft.x)}"></label>
            <label class="field">Заметка<textarea id="d-note" rows="2" placeholder="Подмена, переработка, кто менял…">${esc(draft.note)}</textarea></label>
            <div class="day-total" id="d-total"></div>`;
          const bind = (id, key) => { const i = f.querySelector(id); if (i) i.addEventListener('input', () => { draft[key] = i.value; updTotal(); }); };
          bind('#d-h', 'h'); bind('#d-b', 'b'); bind('#d-n', 'n'); bind('#d-x', 'x'); bind('#d-note', 'note');
          updTotal();
        };
        root.querySelector('#d-types').addEventListener('click', ev => {
          const b = ev.target.closest('[data-t]');
          if (!b) return;
          if ((b.dataset.t || null) !== sel) { draft.h = undefined; draft.b = undefined; draft.n = undefined; }
          sel = b.dataset.t || null;
          renderTypes(); renderFields();
        });
        root.querySelector('#d-save').onclick = () => {
          pushUndo();
          const out = entry();
          if (out) S.days[k] = out; else delete S.days[k];
          if (holOverride() === undefined) delete S.hol[k]; else S.hol[k] = holOverride();
          save(); render(); api.close();
        };
        root.querySelector('#d-clear').onclick = () => {
          pushUndo(); delete S.days[k]; save(); render(); api.close();
        };
        root.querySelector('#d-hol').addEventListener('change', ev => { holOn = ev.target.checked; updTotal(); });
        renderTypes(); renderFields();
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
      until: 'month',
      overwrite: true,
    };
    const presets = PRESETS.filter(p => !p.needs || p.needs.every(typeById));

    const seq = () => {
      if (st.preset === 'custom') return st.custom;
      const p = presets.find(x => x.id === st.preset);
      return p.seq.map(x => x === 'W' ? st.work : x);
    };
    const endKey = () => {
      const s = parseKey(st.start);
      const add = { month: 0, '3m': 2, '6m': 5, year: 11 - s.getMonth(), '12m': 11 }[st.until];
      return keyOfDate(new Date(s.getFullYear(), s.getMonth() + add + 1, 0));
    };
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
        <div class="line"><span>Заполнить до</span>
          <select id="a-until" class="sel">
            <option value="month">конца месяца</option><option value="3m">+3 месяца</option><option value="6m">+6 месяцев</option>
            <option value="year">конца года</option><option value="12m">+12 месяцев</option>
          </select></div>
        <label class="line"><span>Заменять отмеченные дни<small>иначе заполнятся только пустые</small></span><span class="toggle"><input type="checkbox" id="a-over" checked><i></i></span></label>
      </div>
      <button class="btn primary" id="a-go">Заполнить</button>
      <button class="btn danger" id="a-clear">Очистить ${MONTHS[view.m].toLowerCase()}</button>`, {
      onMount(api) {
        const root = api.el;
        const startI = root.querySelector('#a-start');
        startI.value = st.start;
        const sel = root.querySelector('#a-until');
        const draw = () => {
          root.querySelector('#a-presets').innerHTML = presets.map(p =>
            `<button class="chip${st.preset === p.id ? ' on' : ''}" data-p="${p.id}" style="padding-left:12px">${esc(p.label)}</button>`).join('');
          const usesW = st.preset !== 'custom' && presets.find(p => p.id === st.preset).seq.includes('W');
          root.querySelector('#a-work').innerHTML = usesW ? `<div class="stack"><h3>Смена</h3><div class="chips">${wt.map(t =>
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
        sel.addEventListener('change', () => { st.until = sel.value; draw(); });
        root.querySelector('#a-over').addEventListener('change', ev => { st.overwrite = ev.target.checked; draw(); });
        root.querySelector('#a-go').onclick = () => {
          const pl = plan();
          pushUndo();
          Object.assign(S.days, pl.set);
          pl.del.forEach(k => delete S.days[k]);
          save();
          const s = parseKey(st.start);
          view.y = s.getFullYear(); view.m = s.getMonth();
          render(); api.close();
          toast(`Отмечено: ${pl.count} ${plural(pl.count, ['смена', 'смены', 'смен'])}`, { label: 'Отменить', fn: undo });
        };
        root.querySelector('#a-clear').onclick = async () => {
          const prefix = `${view.y}-${pad(view.m + 1)}-`;
          const keys = Object.keys(S.days).filter(k => k.startsWith(prefix));
          if (!keys.length) { toast('В этом месяце нечего очищать'); return; }
          if (!await ask(`Стереть все отметки за ${MONTHS[view.m].toLowerCase()}? (${keys.length})`, 'Стереть')) return;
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
    const inputLine = (key, label, unit, sub = '') =>
      `<label class="line"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span><span class="inp"><input data-s="${key}" inputmode="decimal" value="${esc(st[key])}"><span class="unit">${unit}</span></span></label>`;
    const toggleLine = (key, label, sub = '') =>
      `<label class="line"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span><span class="toggle"><input type="checkbox" data-s="${key}"${st[key] ? ' checked' : ''}><i></i></span></label>`;
    const seg = (key, opts) => `<span class="seg" data-seg="${key}">${opts.map(([v, l]) => `<button data-v="${v}" class="${st[key] === v ? 'on' : ''}">${l}</button>`).join('')}</span>`;

    openSheet(`${head('Настройки')}
      <h3>Оплата</h3>
      <div class="group">
        ${inputLine('rate', 'Ставка в час', '₸')}
        ${inputLine('nightPct', 'Доплата за ночные', '%', 'часы с 22:00 до 6:00, по ТК РК не меньше 50%')}
        ${toggleLine('holidayOn', 'Праздники оплачиваются выше', 'праздничные дни РК')}
        ${inputLine('holidayMult', 'Коэффициент за праздник', '×', 'по ТК РК не меньше 1,5')}
        ${toggleLine('ratesNet', 'Ставка — сумма на руки', 'налоги уже вычтены, приложение их не считает')}
      </div>
      <div class="stack" id="s-tax"${st.ratesNet ? ' hidden' : ''}>
      <h3>Удержания</h3>
      <div class="group">
        ${inputLine('opvPct', 'ОПВ', '%', 'пенсионные взносы')}
        ${inputLine('vosmsPct', 'ВОСМС', '%', 'взносы на медстрахование')}
        ${inputLine('ipnPct', 'ИПН', '%')}
        ${inputLine('deduction', 'Вычет в месяц', '₸', '30 МРП = 129 750 ₸. Поставьте 0, если вычет берёт другой работодатель')}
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
      </div>
      <h3>Резервная копия</h3>
      <p class="hint">Всё хранится только в этом браузере. Если удалить приложение с экрана «Домой» или очистить данные Safari, отметки пропадут. Сохраняйте копию раз в месяц.</p>
      <div class="row-btns"><button class="btn" id="s-export">Сохранить файл</button><button class="btn" id="s-copy">Скопировать</button></div>
      <div class="row-btns"><button class="btn" id="s-import">Загрузить файл</button><button class="btn" id="s-paste">Вставить текст</button></div>
      <input type="file" id="s-file" accept=".json,application/json" hidden>
      <h3${navigator.serviceWorker && navigator.serviceWorker.controller ? '' : ' hidden'}>Приложение</h3>
      <div class="group"${navigator.serviceWorker && navigator.serviceWorker.controller ? '' : ' hidden'}>
        <div class="line"><span>Версия ${APP_VERSION}<small>обновления приходят сами при запуске с интернетом</small></span><button class="pill" id="s-update">Проверить</button></div>
      </div>
      <button class="btn danger" id="s-reset">Удалить все данные</button>`, {
      onMount(api) {
        const root = api.el;
        const changed = () => { save(); render(); };

        root.querySelectorAll('input[data-s]').forEach(i => {
          i.addEventListener(i.type === 'checkbox' ? 'change' : 'input', () => {
            st[i.dataset.s] = i.type === 'checkbox' ? i.checked : num(i.value);
            root.querySelector('#s-tax').hidden = !!st.ratesNet;
            changed();
          });
        });
        root.querySelectorAll('[data-seg]').forEach(s => s.addEventListener('click', ev => {
          const b = ev.target.closest('button'); if (!b) return;
          st[s.dataset.seg] = b.dataset.v;
          s.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
          changed();
        }));

        const drawBonuses = () => {
          const box = root.querySelector('#s-bonuses');
          box.innerHTML = st.bonuses.map(b => `
            <div class="bonus" data-id="${esc(b.id)}">
              <input data-f="name" value="${esc(b.name)}" placeholder="Название" aria-label="Название">
              <input data-f="value" class="val" inputmode="decimal" value="${esc(b.value)}" aria-label="Размер">
              <span class="seg"><button data-k="pct" class="${b.kind === 'pct' ? 'on' : ''}">%</button><button data-k="fixed" class="${b.kind === 'fixed' ? 'on' : ''}">₸/мес</button></span>
              <button class="x" data-del aria-label="Удалить">×</button>
            </div>`).join('') + '<button class="addline" id="s-add-bonus">+ Добавить надбавку</button>';
        };
        const bonusBox = root.querySelector('#s-bonuses');
        bonusBox.addEventListener('input', ev => {
          const row = ev.target.closest('.bonus'); if (!row) return;
          const b = st.bonuses.find(x => x.id === row.dataset.id);
          b[ev.target.dataset.f] = ev.target.dataset.f === 'value' ? num(ev.target.value) : ev.target.value;
          changed();
        });
        bonusBox.addEventListener('click', ev => {
          const btn = ev.target.closest('button'); if (!btn) return;
          if (btn.id === 's-add-bonus') { st.bonuses.push({ id: uid(), name: 'Премия', kind: 'pct', value: 0 }); drawBonuses(); changed(); return; }
          const row = btn.closest('.bonus'); if (!row) return;
          const b = st.bonuses.find(x => x.id === row.dataset.id);
          if ('del' in btn.dataset) st.bonuses = st.bonuses.filter(x => x !== b);
          else if (btn.dataset.k) b.kind = btn.dataset.k;
          drawBonuses(); changed();
        });

        const drawTypes = () => {
          root.querySelector('#s-types').innerHTML = S.types.map(t => `
            <button class="typerow" data-type="${esc(t.id)}">
              <span class="chip-sw">${swatch(t)}</span>
              <span><b>${esc(t.name)}</b><small>${t.work ? `${timeOf(t) ? timeOf(t) + ' · ' : ''}${fmtH(num(t.hours))} ч${num(t.brk) ? `, ${fmtH(num(t.brk))} ч без оплаты` : ''}${num(t.night) ? `, ночных ${fmtH(num(t.night))}` : ''}${num(t.rate) ? ` · ${fmtMoney(t.rate)}/ч` : ''}` : 'без оплаты'}</small></span>
              <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>
            </button>`).join('') + '<button class="addline" data-type="">+ Новый тип смены</button>';
        };
        root.querySelector('#s-types').addEventListener('click', ev => {
          const b = ev.target.closest('[data-type]'); if (!b) return;
          openType(b.dataset.type || null, () => { drawTypes(); changed(); });
        });

        root.querySelector('#s-export').onclick = exportFile;
        root.querySelector('#s-copy').onclick = async () => {
          const txt = JSON.stringify(S);
          try { await navigator.clipboard.writeText(txt); toast('Копия в буфере обмена. Вставьте её в заметки'); }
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
          if (!await ask('Удалить все смены и настройки на этом устройстве? Это нельзя отменить.', 'Удалить всё')) return;
          S = defaults(); undoStack.length = 0; $('#undo-btn').hidden = true; paint = null;
          save(); render(); api.close(); toast('Данные удалены');
        };

        drawBonuses(); drawTypes();
      },
    });
  }

  function openType(id, done) {
    const isNew = !id;
    const t = isNew ? { id: uid(), code: '', name: '', hours: 12, brk: 1, night: 0, color: COLORS[S.types.length % COLORS.length], work: true } : { ...typeById(id) };
    openSheet(`${head(isNew ? 'Новый тип смены' : esc(t.name))}
      <div class="fields2">
        <label class="field">Название<input id="t-name" value="${esc(t.name)}" placeholder="Сутки"></label>
        <label class="field">Код в клетке<input id="t-code" value="${esc(t.code)}" maxlength="3" placeholder="С"></label>
      </div>
      <div class="group">
        <label class="line"><span>Рабочая смена<small>выключите для отпуска, больничного</small></span><span class="toggle"><input type="checkbox" id="t-work"${t.work ? ' checked' : ''}><i></i></span></label>
      </div>
      <div class="stack" id="t-workfields">
        <div class="fields2">
          <label class="field">Начало<input type="time" id="t-start" value="${esc(t.start || '')}"></label>
          <label class="field">Конец<input type="time" id="t-end" value="${esc(t.end || '')}"></label>
        </div>
        <div class="fields3">
          <label class="field">Смена, ч<input id="t-hours" inputmode="decimal" value="${esc(t.hours)}"></label>
          <label class="field">Без оплаты<input id="t-brk" inputmode="decimal" value="${esc(t.brk || 0)}"></label>
          <label class="field">Ночных<input id="t-night" inputmode="decimal" value="${esc(t.night)}"></label>
        </div>
        <p class="hint">«Без оплаты» — обед и перерывы, которые не оплачиваются. Ночные считаются только из оплаченных часов.</p>
        <label class="field">Своя ставка, ₸/ч<input id="t-rate" inputmode="decimal" value="${esc(t.rate || '')}" placeholder="как в настройках (${esc(S.settings.rate)} ₸)"></label>
      </div>
      <h3>Цвет</h3>
      <div class="colors" id="t-colors">${COLORS.map(c => `<button style="--c:${c}" data-c="${c}" class="${t.color === c ? 'on' : ''}" aria-label="Цвет ${c}"></button>`).join('')}</div>
      <div class="row-btns">${isNew ? '' : '<button class="btn danger" id="t-del">Удалить</button>'}<button class="btn primary" id="t-save">Сохранить</button></div>`, {
      onMount(api) {
        const r = api.el;
        const wf = r.querySelector('#t-workfields');
        const work = r.querySelector('#t-work');
        const sync = () => { wf.hidden = !work.checked; };
        work.addEventListener('change', sync); sync();
        const onTime = () => {
          const sp = spanOf(r.querySelector('#t-start').value, r.querySelector('#t-end').value);
          if (!sp) return;
          r.querySelector('#t-hours').value = fmtH(sp.hours).replace(/\s/g, '');
          r.querySelector('#t-night').value = fmtH(sp.night).replace(/\s/g, '');
        };
        r.querySelector('#t-start').addEventListener('change', onTime);
        r.querySelector('#t-end').addEventListener('change', onTime);
        r.querySelector('#t-colors').addEventListener('click', ev => {
          const b = ev.target.closest('[data-c]'); if (!b) return;
          t.color = b.dataset.c;
          r.querySelectorAll('#t-colors button').forEach(x => x.classList.toggle('on', x === b));
        });
        r.querySelector('#t-save').onclick = () => {
          t.name = r.querySelector('#t-name').value.trim() || 'Смена';
          t.code = (r.querySelector('#t-code').value.trim() || t.name.slice(0, 1)).toUpperCase().slice(0, 3);
          t.work = work.checked;
          t.hours = num(r.querySelector('#t-hours').value);
          t.night = num(r.querySelector('#t-night').value);
          t.brk = num(r.querySelector('#t-brk').value);
          const st0 = r.querySelector('#t-start').value, en0 = r.querySelector('#t-end').value;
          if (st0 && en0) { t.start = st0; t.end = en0; } else { delete t.start; delete t.end; }
          const rate = num(r.querySelector('#t-rate').value);
          if (rate > 0) t.rate = rate; else delete t.rate;
          if (isNew) S.types.push(t); else S.types[S.types.findIndex(x => x.id === t.id)] = t;
          api.close(); done();
        };
        const del = r.querySelector('#t-del');
        if (del) del.onclick = async () => {
          if (S.types.length < 2) { toast('Нужен хотя бы один тип смены'); return; }
          const used = Object.keys(S.days).filter(k => S.days[k].t === t.id);
          const ok = await ask(used.length ? `Удалить «${t.name}»? Отметки этого типа тоже удалятся (${used.length}).` : `Удалить «${t.name}»?`);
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
      if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: 'Смена — копия' }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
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
      onMount(api) { api.el.querySelector('#p-go').onclick = () => { if (importText(api.el.querySelector('#p-txt').value, parent)) api.close(); }; },
    });
  }
  function importText(txt, parent) {
    let data;
    try { data = normalize(JSON.parse(txt)); } catch (e) { toast('Не получилось прочитать копию. Проверьте, что текст скопирован целиком'); return false; }
    pushUndo();
    S = data; paint = null; save(); render();
    parent && parent.close();
    toast(`Загружено: ${Object.keys(S.days).length} ${plural(Object.keys(S.days).length, ['отметка', 'отметки', 'отметок'])}`);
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

  /* ---------- Старт ---------- */
  render();
  window.addEventListener('focus', () => renderSummary());
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
    checkUpdate();
    // На iPhone приложение часто не перезапускается, а возвращается из фона
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') { renderSummary(); renderGrid(); checkUpdate(); }
    });
  }
})();
