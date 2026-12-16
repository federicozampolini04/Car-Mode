// Il giorno in grande, in maiuscole sottili e spaziate, sotto la data e "- ora -", su un cielo notturno.
const M = Modifier, { Light, Normal } = FontWeight, P = ColorProvider;
const TOP = P("#1E3350", "#13233A"), DEEP = P("#0C1726", "#070E19"), INK = P("#F5F7FA", "#F5F7FA"), SOFT = P("#B4C3D4", "#A9BBCF"), DIM = P("#9AABC2", "#8DA0B8");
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
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, textAlign: TextAlign.Center, ...more });
const SPREAD = 0.45;   // letter spacing as a share of the size: the wide look of the photo
const fitSize = (text, room, most) => Math.floor(Math.min(most, room * 0.9 / ([...text].length * (0.72 + SPREAD))));
const spaced = (text, size, color, weight = Light) => say(text, size, weight, color, M, { letterSpacing: Math.round(size * SPREAD * 10) / 10 });

widget = {
  initialState: {},
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.size, E = W < 150 || H < 130 ? 16 : 20, inner = W - 2 * E, today = dayOf(ctx.now, ctx.timeZone);
    const long = sayDay(today, ctx.locale, { weekday: "long" }).toUpperCase(), short = sayDay(today, ctx.locale, { weekday: "short" }).replace(".", "").toUpperCase();
    const date = sayDay(today, ctx.locale, { day: "numeric", month: "long", year: "numeric" }).toUpperCase() + ".";
    const meta = W < 150 ? 13 : 15, dateLine = spaced(date, meta, SOFT, Normal), dateFits = [...date].length * meta * (0.7 + SPREAD) <= inner * 0.95;
    const shortDate = spaced(sayDay(today, ctx.locale, { day: "numeric", month: "short" }).replace(".", "").toUpperCase(), meta, SOFT, Normal);
    const time = Row(M, { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8) },
      say("-", meta, Normal, SOFT), TextClock({ format24Hour: "H:mm", format12Hour: "h:mm a", fontSize: meta, fontWeight: Normal, color: SOFT }), say("-", meta, Normal, SOFT));
    const first = /^en-US/.test(ctx.locale) ? 0 : 1, idx = (partsOf(today).weekday - first + 7) % 7;
    const week = () => Row(M.fillMaxWidth(), weekdayLabels(ctx.locale, first).map((l, i) => Column(M.weight(1), { horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(2) },
      say(l.toUpperCase(), 13, i === idx ? Normal : Light, i === idx ? INK : DIM), say(partsOf(today - idx + i).n, 13, i === idx ? Normal : Light, i === idx ? INK : DIM))));
    const withWeek = f === "large" || f === "wide" && H >= 180, metaH = 2 * Math.ceil(meta * 1.3) + 8 + (withWeek ? 56 : 0);
    // tall: the day runs down the widget, 1 letter a line.
    const letters = () => { const n = [...long].length, s = Math.floor(Math.min(56, (H - 2 * E - metaH - 24) / (n * 1.2))); return Column(M, { horizontalAlignment: Alignment.CenterHorizontally }, [...long].map(c => say(c, s, Light, INK))); };
    const word = f === "small" || f === "wide" && H < 160 && inner < 300 ? short : long;
    const heroSize = Math.min(fitSize(word, inner, 80), Math.floor((H - 2 * E - metaH - 16) / 1.25));
    const body = f === "tall" && H >= 300 ? letters() : spaced(word, heroSize, INK);
    const flat = f === "wide" && H < 160;
    return Surface({ color: Brush.verticalGradient([TOP, DEEP]), contentColor: INK },
      Column(M.fillMaxSize().padding(E), { horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: withWeek ? Arrangement.SpaceEvenly : Arrangement.spacedBy(8, Alignment.CenterVertically) },
        body, withWeek ? Column(M, { horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(8) }, dateFits ? dateLine : shortDate, time) : null,
        withWeek ? null : flat ? null : Spacer(M.height(4)), withWeek ? null : dateFits ? dateLine : shortDate, withWeek ? null : time, withWeek ? week() : null));
  },
};
