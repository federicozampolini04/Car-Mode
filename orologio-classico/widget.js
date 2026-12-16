// Orologio classico a lancette nei colori dello sfondo. Le lancette si spostano ogni minuto (timeline).
const M = Modifier, { SemiBold, Bold, Normal } = FontWeight;
const C = MaterialTheme.colorScheme, K = { ground: C.primaryContainer, ink: C.onPrimaryContainer, soft: C.onPrimaryContainer, dial: C.primary, hand: C.onPrimary, accent: C.primary, onAccent: C.onPrimary, track: C.inversePrimary };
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
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const weekNumber = day => { const thursday = day - (partsOf(day).weekday + 6) % 7 + 3; return 1 + Math.floor((thursday - dayAt(partsOf(thursday).year, 1, 1)) / 7); };
const dayOfYear = day => day - dayAt(partsOf(day).year, 1, 1) + 1;
const weekdayLabels = (locale, firstWeekday = 0, width = "narrow") => daysFrom(3 + firstWeekday, 7).map(day => sayDay(day, locale, { weekday: width }));
// SYSTEM
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...more });
// The dial: 12 ticks in ONE path, 2 hands and a hub, in a viewport of 100.
const pt = (deg, r) => [50 + r * Math.sin(deg * Math.PI / 180), 50 - r * Math.cos(deg * Math.PI / 180)].map(v => Math.round(v * 10) / 10);
const TICKS = Path(Array.from({ length: 12 }, (_, i) => "M" + pt(i * 30, i % 3 ? 39 : 33).join(" ") + "L" + pt(i * 30, 44).join(" ")).join(""));
const timeAt = (now, zone) => { const p = {}; for (const { type, value } of formatOf("en-GB", { timeZone: zone, hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date(now))) p[type] = +value; return p; };
const dial = (s, now, zone) => { const { hour, minute } = timeAt(now, zone), k = s / 100, cap = StrokeCap.Round;
  return Canvas(M.size(s).semantics({ contentDescription: "Ore " + hour + ":" + String(minute).padStart(2, "0") }), { viewport: [100, 100] }, d => {
    d.drawCircle({ color: K.dial, radius: 49, center: Offset(50, 50) });
    d.drawPath({ path: TICKS, color: K.hand, style: Stroke({ width: Math.max(1.5, 2.4 * k), cap }) });
    d.drawLine({ color: K.hand, start: Offset(50, 50), end: Offset(...pt((hour % 12 + minute / 60) * 30, 24)), strokeWidth: Math.max(3, 6 * k), cap });
    d.drawLine({ color: K.hand, start: Offset(50, 50), end: Offset(...pt(minute * 6, 37)), strokeWidth: Math.max(2, 3.6 * k), cap });
    d.drawCircle({ color: K.hand, radius: 4.5, center: Offset(50, 50) });
  }); };

widget = {
  initialState: {},
  refreshMinutes: 15,
  timeline(ctx) { const next = Math.floor(ctx.now / 60000) * 60000; return Array.from({ length: 60 }, (_, i) => ({ at: next + (i + 1) * 60000, state: {} })); },
  render(ctx) {
    const W = ctx.width, H = ctx.height, E = edge(ctx), f = ctx.size, inner = W - 2 * E, today = dayOf(ctx.now, ctx.timeZone), p = partsOf(today);
    const first = /^en-US/.test(ctx.locale) ? 0 : 1, labels = weekdayLabels(ctx.locale, first).map(l => l.toUpperCase());
    const weekday = sayDay(today, ctx.locale, { weekday: "long" }), dayMonth = sayDay(today, ctx.locale, { day: "numeric", month: "long" });
    const head = (big, m = M, tight = W < 150) => Column(m, { verticalArrangement: Arrangement.spacedBy(4) },
      say(weekday.charAt(0).toUpperCase() + weekday.slice(1), big ? 28 : tight ? 15 : 17, Bold, K.ink), say(dayMonth, tight ? 13 : 15, Normal, K.soft));
    const headH = big => (big ? 34 : W < 150 ? 18 : 20) + 4 + (W < 150 ? 16 : 18);
    const firstDay = dayAt(p.year, p.month, 1), offset = (partsOf(firstDay).weekday - first + 7) % 7, n = dayAt(p.year, p.month + 1, 1) - firstDay;
    const month = m => Column(m, { verticalArrangement: Arrangement.spacedBy(8) },
      say(sayDay(today, ctx.locale, { month: "long" }).replace(/^./, c => c.toUpperCase()), 15, SemiBold, K.ink),
      Row(M.fillMaxWidth(), labels.map(l => Box(M.weight(1), { contentAlignment: Alignment.Center }, say(l, 13, Normal, K.soft)))),
      Dots(M.fillMaxWidth().semantics({ contentDescription: "Giorno " + p.n + " di " + n }), { data: [...Array(offset).fill(null), ...Array.from({ length: n }, (_, i) => (i + 1 < p.n ? 0.5 : i + 1 === p.n ? 1 : 0))], columns: 7, gap: 0.3, color: K.accent, empty: K.track, today: offset + p.n - 1 }),
      say("Settimana " + weekNumber(today) + " · giorno " + dayOfYear(today), 13, Normal, K.soft, M, { maxLines: 2 }));
    const face = s => dial(Math.max(48, Math.floor(s)), ctx.now, ctx.timeZone);
    const center = { contentAlignment: Alignment.Center }, root = node => Surface({ color: K.ground, contentColor: K.ink }, node), page = M.fillMaxSize().padding(E);
    if (f === "small") return root(Column(page, head(false), Box(M.weight(1).fillMaxWidth().padding({ top: 8 }), center, face(Math.min(inner, H - 2 * E - headH(false) - 8)))));
    const idx = (p.weekday - first + 7) % 7;
    const week = () => Column(M.fillMaxWidth(), { verticalArrangement: Arrangement.spacedBy(4) },
      Row(M.fillMaxWidth(), labels.map((l, i) => say(l, 13, i === idx ? Bold : Normal, K.soft, M.weight(1), { textAlign: TextAlign.Center }))),
      Dots(M.fillMaxWidth().semantics({ contentDescription: "Settimana, oggi " + weekday }), { data: labels.map((_, i) => (i < idx ? 0.5 : i === idx ? 1 : 0)), columns: 7, gap: 0.3, color: K.accent, empty: K.track, today: idx }));
    const days = () => Column(M.fillMaxWidth(), { verticalArrangement: Arrangement.spacedBy(4) }, labels.map((l, i) => Box(M.fillMaxWidth().height(28).background(i === idx ? K.accent : Color.Transparent, CircleShape).padding({ horizontal: 10 }), { contentAlignment: Alignment.CenterStart },
      say(sayDay(today - idx + i, ctx.locale, { weekday: "short", day: "numeric" }), 13, i === idx ? Bold : Normal, i === idx ? K.onAccent : K.soft))));
    if (f === "wide") { const s = Math.min(H - 2 * E, inner / 2), room = inner - s - 16; return root(Row(page, { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(16) },
      H >= 160 ? Column(M.weight(1).fillMaxHeight(), head(room >= 150, M, room < 110), Spacer(M.weight(1)), week()) : head(false, M.weight(1), room < 110), face(s))); }
    if (f === "large" && H < 480) { const s = Math.min(inner / 2 - 8, H - 2 * E - headH(true) - 16); return root(Column(page, head(true),
      Row(M.weight(1).fillMaxWidth().padding({ top: 16 }), { horizontalArrangement: Arrangement.spacedBy(16), verticalAlignment: Alignment.CenterVertically }, face(s), month(M.weight(1))))); }
    const big = f === "large", high = H >= 480, w = Math.min(inner, 168), mh = !high ? (big ? 0 : 56) : big ? 90 + Math.ceil(w / 7) * Math.ceil((offset + n) / 7) : 7 * 32;
    return root(Column(page, head(big), Box(M.weight(1).fillMaxWidth().padding({ vertical: 12 }), center, face(Math.min(inner, H - 2 * E - headH(big) - 24 - mh))), !high ? (big ? null : week()) : big ? month(M.width(w)) : days()));
  },
};
