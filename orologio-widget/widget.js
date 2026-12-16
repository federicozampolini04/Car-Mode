// Orologio nei colori dello sfondo: l'ora ticchetta da sola, un anello si riempie col giorno.
const M = Modifier, { SemiBold, Bold, Normal } = FontWeight;
const C = MaterialTheme.colorScheme, K = { ground: C.primaryContainer, ink: C.onPrimaryContainer, soft: C.onPrimaryContainer, accent: C.primary, onAccent: C.onPrimary, track: C.inversePrimary };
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
const weekdayLabels = (locale, firstWeekday = 0, width = "narrow") => daysFrom(3 + firstWeekday, 7).map(day => sayDay(day, locale, { weekday: width }));
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
// SYSTEM
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...more });
const heroSize = (room, most = 48) => [48, 34, 28].find(s => s <= most && 2.95 * s <= room * 0.92) ?? 20;   // "23:59"
const dayBounds = now => { const d = new Date(now); return [new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime()]; };

widget = {
  initialState: {},
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  render(ctx) {
    const W = ctx.width, H = ctx.height, E = edge(ctx), f = ctx.size, inner = W - 2 * E, today = dayOf(ctx.now, ctx.timeZone), during = dayBounds(ctx.now), h12 = ctx.units.hours === 12;
    const first = /^en-US/.test(ctx.locale) ? 0 : 1, idx = (partsOf(today).weekday - first + 7) % 7;
    const dateSize = W < 150 ? 13 : 15, headH = (room, most) => Math.ceil(dateSize * 1.2) + 4 + Math.ceil(heroSize(room, most) * 1.2);
    const date = long => say(sayDay(today, ctx.locale, long ? { weekday: "long", day: "numeric", month: "long" } : { weekday: "short", day: "numeric", month: "short" }), dateSize, Normal, K.soft);
    const clock = (room, most) => TextClock({ format24Hour: "H:mm", format12Hour: "h:mm", fontSize: heroSize(room, most), fontWeight: Bold, color: K.ink });
    const head = (room, long, most, m = M) => Column(m, { verticalArrangement: Arrangement.spacedBy(4) }, date(long), clock(room, most));
    const ring = s => Box(M.size(s), { contentAlignment: Alignment.Center },
      CircularProgressIndicator(M.size(s).semantics({ contentDescription: "Giornata trascorsa" }), { during, strokeWidth: Math.max(8, Math.round(s / 12)), color: K.accent, trackColor: K.track }),
      s >= 64 ? say(sayDay(today, ctx.locale, { weekday: s >= 130 ? "long" : "short" }), s >= 130 ? 17 : 15, SemiBold, K.ink) : null);
    const labels = weekdayLabels(ctx.locale, first).map(l => l.toUpperCase());
    const week = room => Row(M.fillMaxWidth(), labels.map((l, i) => Box(M.weight(1).height(28).semantics({ contentDescription: i === idx ? "Oggi" : l }), { contentAlignment: Alignment.Center },
      Box(i === idx ? M.size(Math.min(26, room / 7)).background(K.accent, CircleShape) : M, { contentAlignment: Alignment.Center }, say(l, 13, i === idx ? Bold : Normal, i === idx ? K.onAccent : K.soft)))));
    const p = partsOf(today), firstDay = dayAt(p.year, p.month, 1), offset = (partsOf(firstDay).weekday - first + 7) % 7, n = dayAt(p.year, p.month + 1, 1) - firstDay;
    const month = m => Column(m, { verticalArrangement: Arrangement.spacedBy(8) },
      say(sayDay(today, ctx.locale, { month: "long" }), 15, SemiBold, K.ink),
      Row(M.fillMaxWidth(), labels.map(l => Box(M.weight(1), { contentAlignment: Alignment.Center }, say(l, 13, Normal, K.soft)))),
      Dots(M.fillMaxWidth().semantics({ contentDescription: "Giorno " + p.n + " di " + n }), { data: [...Array(offset).fill(null), ...Array.from({ length: n }, (_, i) => (i + 1 < p.n ? 0.45 : i + 1 === p.n ? 1 : 0))], columns: 7, gap: 0.3, color: K.accent, today: offset + p.n - 1 }));
    const root = node => Surface({ color: K.ground, contentColor: K.ink }, node), page = M.fillMaxSize().padding(E);
    if (f === "small" && inner >= 160) { const s = Math.min(H - 2 * E, Math.round(inner * 0.45)); return root(Row(page, { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) }, head(inner - s - 12, false, 48, M.weight(1)), ring(s))); }
    if (f === "small") return root(Column(page, head(inner, false, 28), Box(M.weight(1).fillMaxWidth().padding({ top: 8 }), { contentAlignment: Alignment.Center }, ring(Math.max(48, Math.min(inner, H - 2 * E - headH(inner, 28) - 8))))));
    if (f === "wide" && H < 160) return root(Row(page, { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) },
      Box(M.weight(1), head(inner - (H - 2 * E) - 12, false)), ring(H - 2 * E)));
    if (f === "wide") { const s = Math.min(H - 2 * E, inner / 2 - 8), room = inner - s - 16; return root(Row(page, { horizontalArrangement: Arrangement.spacedBy(16), verticalAlignment: Alignment.CenterVertically },
      Column(M.weight(1).fillMaxHeight(), Column(M, { verticalArrangement: Arrangement.spacedBy(4) }, say(sayDay(today, ctx.locale, { weekday: "long", day: "numeric", month: "long" }), dateSize, Normal, K.soft, M, { maxLines: 2 }), clock(room)), Spacer(M.weight(1)), week(room)), ring(s))); }
    if (f === "large" && H >= 480) { const w = Math.min(inner, 168), mh = 200, s = Math.max(120, Math.min(inner, H - 2 * E - headH(inner) - mh - 24)); return root(Column(page, head(inner, true),
      Box(M.weight(1).fillMaxWidth().padding({ vertical: 12 }), { contentAlignment: Alignment.Center }, ring(s)), month(M.width(w)))); }
    if (f === "large") { const s = Math.min(inner / 2 - 8, H - 2 * E - headH(inner) - 16); return root(Column(page, head(inner, true),
      Row(M.weight(1).fillMaxWidth().padding({ top: 16 }), { horizontalArrangement: Arrangement.spacedBy(16), verticalAlignment: Alignment.CenterVertically }, ring(s), month(M.weight(1))))); }
    const s = Math.max(64, Math.min(inner, H - 2 * E - headH(inner) - 28 - 24));
    const days = () => Column(M.fillMaxWidth(), { verticalArrangement: Arrangement.spacedBy(4) }, labels.map((l, i) => Row(M.fillMaxWidth().height(28).background(i === idx ? K.accent : Color.Transparent, CircleShape).padding({ horizontal: 10 }), { verticalAlignment: Alignment.CenterVertically },
      say(sayDay(today - idx + i, ctx.locale, { weekday: "short" }), 13, i === idx ? Bold : Normal, i === idx ? K.onAccent : K.soft, M.weight(1)), say(partsOf(today - idx + i).n, 13, i === idx ? Bold : Normal, i === idx ? K.onAccent : K.soft))));
    return root(Column(page, head(inner, false), Box(M.weight(1).fillMaxWidth().padding({ vertical: 12 }), { contentAlignment: Alignment.Center }, ring(s)), H >= 480 ? days() : week(inner)));
  },
};
