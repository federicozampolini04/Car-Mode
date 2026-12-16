// Training days as a dot grid, weeks in columns, on the beige of the person's other widget. Dot-matrix numbers, 1 red accent.
const M = Modifier, { Normal, SemiBold } = FontWeight, P = ColorProvider;
const FOG = P("#9F958A", "#9F958A"), FOG2 = P("#8A7F74", "#8A7F74"), INK = P("#1F1813", "#1F1813"), RED = P("#B3141B", "#B3141B"), WHITE = P("#FFFFFF", "#FFFFFF");
const TRACK = Color("#1F1813").copy({ alpha: 0.16 }), GOAL = 3, KEEP = 600;
// Days already done before the widget, read from the person's 2 screenshots of their habit app (29 Apr - 10 Dec 2026).
const PAST = "2026-04-29 2026-04-30 2026-05-01 2026-05-04 2026-05-05 2026-05-07 2026-05-08 2026-05-11 2026-05-12 2026-05-14 2026-05-15 2026-05-18 2026-05-19 2026-05-20 2026-05-21 2026-05-22 2026-05-25 2026-05-26 2026-05-28 2026-05-30 2026-05-31 2026-06-01 2026-06-02 2026-06-04 2026-06-05 2026-06-08 2026-06-09 2026-06-10 2026-06-11 2026-06-12 2026-06-13 2026-06-15 2026-06-16 2026-06-17 2026-06-29 2026-07-06 2026-07-07 2026-07-08 2026-07-09 2026-07-10 2026-07-11 2026-07-14 2026-07-15 2026-07-16 2026-07-20 2026-07-21 2026-07-22 2026-07-23 2026-07-27 2026-07-28 2026-07-29 2026-07-30 2026-07-31 2026-08-03 2026-08-04 2026-08-05 2026-08-06 2026-08-07 2026-08-08 2026-08-10 2026-08-11 2026-08-12 2026-08-14 2026-08-17 2026-08-18 2026-08-19 2026-08-20 2026-08-21 2026-08-24 2026-08-25 2026-08-26 2026-08-27 2026-08-31 2026-09-01 2026-09-02 2026-09-08 2026-09-10 2026-09-11 2026-09-21 2026-09-22 2026-09-23 2026-09-24 2026-09-28 2026-09-29 2026-09-30 2026-10-03 2026-10-05 2026-10-07 2026-10-08 2026-10-12 2026-10-13 2026-10-14 2026-10-15 2026-10-21 2026-10-26 2026-10-27 2026-10-28 2026-10-30 2026-11-03 2026-11-04 2026-11-05 2026-11-09 2026-11-10 2026-11-16 2026-11-17 2026-11-18 2026-11-23 2026-12-01 2026-12-03 2026-12-09 2026-12-10".split(" ").map(s => Date.parse(s + "T00:00:00Z") / 86400000);
// DATES (from start.js, as they are)
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const streak = (markOf, today) => { if (markOf(today) === false) return 0; let n = 0; for (let day = markOf(today) ? today : today - 1; markOf(day) && n < 3660; day--) n++; return n; };
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
// DOT MATRIX (from kit.js, as it is)
const F57 = "0000000ehjlphe4c4444eeh1248vv2421he26aiv22vgu11he68guhhev124888ehhehheehhf12cehhvhhhuhhuhhuehgggheuhhhhhuvgguggvvggugggehgnhhfhhhvhhhe44444e72222ichikokihggggggvhrllhhhhpljhhhehhhhheuhhugggehhhliduhhukihfgge11uv444444hhhhhhehhhhha4hhhllrhhha4ahhhha4444v1248gv0440440000v000op248j300000cc01248g0", K57 = " 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ:-%./";
const matrix = (text, { on = 1, off = 0, columns = 0 } = {}) => { const cs = (String(text) || " ").toUpperCase().split("").map(c => Math.max(0, K57.indexOf(c)) * 7), own = Math.max(0, cs.length * 6 - 1), cols = Math.max(columns, own), l = Math.floor((cols - own) / 2), data = [];
  for (let r = 0; r < 7; r++) for (let i = 0; i < cols; i++) { const j = i - l, c = cs[Math.floor(j / 6)]; data.push(j >= 0 && j < own && j % 6 < 5 && parseInt(F57[c + r], 32) >> (4 - j % 6) & 1 ? on : off); }
  return { data, columns: cols }; };
const sign = (w, text, color, dim, shape = "circle", columns = 0) => { const m = matrix(text, { columns }); return Dots(M.size(w, w / m.columns * 7).semantics({ contentDescription: String(text) }), { ...m, gap: shape === "circle" ? 0.22 : 0.12, shape, color, empty: dim }); };
const signH = (h, text, color) => sign(h / 7 * Math.max(1, String(text).length * 6 - 1), text, color, Color.Transparent);   // a sign h dp high
// SYSTEM
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...more });

widget = {
  initialState: { done: [] },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    toggle(ctx) { const t = dayOf(ctx.now, ctx.timeZone), d = ctx.state.done; ctx.state.done = (d.includes(t) ? d.filter(x => x !== t) : [...d, t].sort((a, b) => a - b)).slice(-KEEP); },
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.size, E = W < 150 || H < 130 ? 16 : 20, inner = W - 2 * E, today = dayOf(ctx.now, ctx.timeZone);
    const set = new Set([...PAST, ...ctx.state.done]), on = set.has(today);
    const run = streak(d => set.has(d) || (d === today ? undefined : false), today), week = weekOf(today, 1).filter(d => set.has(d)).length;
    const narrow = W < 250, flat = H < 160 && !narrow, G = 8;
    const label = narrow ? say("Allenamento", 13, SemiBold, INK) : signH(10, "ALLENAMENTO", INK);
    const digits = signH(28, run, on ? RED : INK), unit = say(run === 1 ? "giorno" : "giorni", 13, SemiBold, INK);
    const weekLine = say(week + " su " + GOAL + " questa settimana", 13, Normal, INK, M, { maxLines: 2 });
    let best = 0, n = 0; for (const d of [...set].sort((a, b) => a - b)) { n = set.has(d - 1) ? n + 1 : 1; best = Math.max(best, n); }
    const record = say("record " + best + (best === 1 ? " giorno" : " giorni"), 13, Normal, INK), roomy = W >= 320, deep = !roomy && H >= 260;
    const foot = roomy ? Row(M.fillMaxWidth(), { verticalAlignment: Alignment.CenterVertically }, Box(M.weight(1), {}, weekLine), record) : deep ? Column(M, { verticalArrangement: Arrangement.spacedBy(2) }, weekLine, record) : weekLine;
    const tap = FilledIconButton(M.size(44), { onClick: action("toggle"), colors: IconButtonDefaults.filledIconButtonColors({ containerColor: on ? RED : INK, contentColor: WHITE }) },
      Icon(on ? "checkDouble" : "check", M.size(20), { bold: true, contentDescription: on ? "Togli l'allenamento di oggi" : "Segna l'allenamento di oggi" }));
    // The grid: bands of 7 rows (Monday on top), 1 column a week, oldest band first. 1 year at most: the band count that shows it with the largest dots; a cell too small for a year shows fewer weeks.
    const grid = (w, h) => { let c = 0, cols = 53, bands = 1;
      for (let b = 1; b <= 8; b++) { const n = Math.ceil(53 / b), cb = Math.min(18, (h - G * (b - 1)) / (7 * b), w / n); if (cb > c) { c = cb; cols = n; bands = b; } }
      if (c < 5) { c = Math.max(5, Math.min(18, h / 7)); cols = Math.max(4, Math.min(53, Math.floor(w / c))); bands = 1; }
      c = Math.floor(c * 10) / 10;
      const first = weekOf(today, 1)[0] - (bands * cols - 1) * 7;
      // A week with GOAL days done covers its other days, future ones too: a light dot (Dots has 1 size of dot, so lighter, not smaller).
      const met = d => daysFrom(d - (partsOf(d).weekday + 6) % 7, 7).filter(x => set.has(x)).length >= GOAL;
      const band = i => { const f = first + i * cols * 7, data = daysFrom(f, cols * 7).map(d => (set.has(d) ? (d === today ? RED : INK) : met(d) ? 0.4 : d > today ? null : 0));
        return Dots(M.size(cols * c, 7 * c), { data, rows: 7, gap: 0.25, shape: "rounded", color: INK, empty: TRACK, ...(i === bands - 1 ? { today: today - f } : {}) }); };
      return Column(M.semantics({ contentDescription: set.size + " giorni di allenamento segnati, " + week + " su " + GOAL + " questa settimana" }), { verticalArrangement: Arrangement.spacedBy(G) }, ...daysFrom(0, bands).map(band)); };
    const page = M.fillMaxSize().padding(E), ground = Brush.verticalGradient([FOG, FOG2]);
    const hero = Row(M, { verticalAlignment: Alignment.Bottom, horizontalArrangement: Arrangement.spacedBy(8) }, digits, unit);
    if (flat) return Surface({ color: ground, contentColor: INK }, Row(page, { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) },
      Column(M, { verticalArrangement: Arrangement.spacedBy(6) }, label, hero), Box(M.weight(1).fillMaxHeight(), { contentAlignment: Alignment.Center }, grid(inner - 170, H - 2 * E - 4)), tap));
    const head = narrow
      ? Column(M.fillMaxWidth(), { verticalArrangement: Arrangement.spacedBy(6) }, label, Row(M.fillMaxWidth(), { verticalAlignment: Alignment.CenterVertically }, Column(M.weight(1), {}, digits, unit), tap))
      : Row(M.fillMaxWidth(), { verticalAlignment: Alignment.Top }, Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(6) }, label, hero), tap);
    const avail = H - 2 * E - (narrow ? 72 : 44) - G, weekH = roomy ? 18 : deep ? 58 : 36, showWeek = avail - weekH - G - 4 >= 35;
    const gh = (showWeek ? avail - weekH - G : avail) - 4;
    return Surface({ color: ground, contentColor: INK }, Column(page, { verticalArrangement: Arrangement.spacedBy(G) },
      head, Box(M.weight(1).fillMaxWidth(), { contentAlignment: Alignment.CenterStart }, grid(inner, gh)), ...(showWeek ? [foot] : [])));
  },
};
