// The day in large drawn letters (thin, geometric, widely spaced), under it the date and "- time -", on a night sky.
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
const weekNumber = day => { const thursday = day - (partsOf(day).weekday + 6) % 7 + 3; return 1 + Math.floor((thursday - dayAt(partsOf(thursday).year, 1, 1)) / 7); };
const dayOfYear = day => day - dayAt(partsOf(day).year, 1, 1) + 1;
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
// SYSTEM
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, textAlign: TextAlign.Center, ...more });
const spaced = (text, size, color, weight = Normal) => say(text, size, weight, color, M, { letterSpacing: Math.round(size * 0.3 * 10) / 10 });
// LETTERS: the 15 that the English weekdays need, drawn as strokes in a box 12 high. [width, path]
const GLYPHS = {
  A: [10, "M0 12L5 0L10 12"], D: [9, "M0 0L3 0A6 6 0 0 1 3 12L0 12"], E: [9, "M0 0L9 0M1.5 6L7.5 6M0 12L9 12"],
  F: [9, "M0 12L0 0L9 0M0 6L7 6"], H: [10, "M0 0L0 12M10 0L10 12M0 6L10 6"], I: [0, "M0 0L0 12"],
  M: [12, "M0 12L3 0L6 8L9 0L12 12"], N: [10, "M0 12L0 0L10 12L10 0"], O: [11, "M5.5 0A5.5 6 0 1 1 5.5 12A5.5 6 0 1 1 5.5 0"],
  R: [9, "M0 12L0 0L5.5 0A3 3 0 0 1 5.5 6L0 6M5 6L9 12"], S: [9, "M9 0L3 0A3 3 0 0 0 3 6L6 6A3 3 0 0 1 6 12L0 12"], T: [10, "M0 0L10 0M5 0L5 12"],
  U: [10, "M0 0L0 7A5 5 0 0 0 10 7L10 0"], W: [12, "M0 0L3 12L6 4L9 12L12 0"], Y: [10, "M0 0L5 6L10 0M5 6L5 12"],
};
const PATHS = Object.fromEntries(Object.entries(GLYPHS).map(([c, [, d]]) => [c, Path(d)]));
const DAYS = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
const GAP = 7, PAD = 1.5;   // the wide spacing of the photo, and room for the stroke's ends
// The word as 1 Canvas, across (or down, 1 letter a line), fitted into w x h dp.
const lettering = (word, w, h, down = false) => {
  const cs = [...word], at = []; let x = 0, y = 0;
  cs.forEach(c => { const gw = GLYPHS[c][0]; at.push(down ? [(12 - gw) / 2, y] : [x, 0]); x += gw + GAP; y += 12 + 6; });
  const vw = (down ? 12 : x - GAP) + 2 * PAD, vh = (down ? y - 6 : 12) + 2 * PAD, k = Math.min(w / vw, h / vh), sw = Math.max(1.5, k * 1.1);
  return Canvas(M.size(Math.floor(vw * k), Math.floor(vh * k)).semantics({ contentDescription: word.charAt(0) + word.slice(1).toLowerCase() }), { viewport: [vw, vh] },
    d => cs.forEach((c, i) => d.translate(at[i][0] + PAD, at[i][1] + PAD, () => d.drawPath({ path: PATHS[c], color: INK, style: Stroke({ width: sw, cap: StrokeCap.Round }) }))));
};

widget = {
  initialState: {},
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.size, E = W < 150 || H < 130 ? 16 : 20, inner = W - 2 * E, today = dayOf(ctx.now, ctx.timeZone), p = partsOf(today);
    const long = DAYS[p.weekday], short = long.slice(0, 3);
    const monthName = formatOf("en-GB", { month: "long", timeZone: "UTC" }).format(new Date(today * DAY)).toUpperCase();
    const date = p.n + " " + monthName + ", " + p.year + ".", meta = W < 150 ? 13 : 15, dateFits = [...date].length * meta * 0.95 <= inner * 0.95;
    const dateLine = spaced(dateFits ? date : p.n + " " + monthName.slice(0, 3), meta - 2, SOFT);
    const time = Row(M, { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8) },
      say("-", meta, Normal, SOFT), TextClock({ format24Hour: "H:mm", format12Hour: "h:mm a", fontSize: meta + 2, fontWeight: Normal, color: INK }), say("-", meta, Normal, SOFT));
    const first = /^en-US/.test(ctx.locale) ? 0 : 1, idx = (p.weekday - first + 7) % 7;
    const week = () => Row(M.fillMaxWidth(), weekdayLabels("en-GB", first).map((l, i) => Column(M.weight(1), { horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(2) },
      say(l.toUpperCase(), 13, i === idx ? Normal : Light, i === idx ? INK : DIM), inner / 7 >= 20 ? say(partsOf(today - idx + i).n, 13, i === idx ? Normal : Light, i === idx ? INK : DIM) : null)));
    const withWeek = f === "large" || f === "tall" || f === "wide" && H >= 180, flat = f === "wide" && H < 160;
    const metaH = 2 * Math.ceil(meta * 1.3) + 8 + (withWeek ? 56 : 0) + (f === "large" ? 24 : 0), room = Math.max(24, H - 2 * E - metaH - 24);
    const down = f === "tall" && H >= 300, word = f === "small" || flat && inner < 300 ? short : long;
    const body = flat ? lettering(word, inner * 0.45, H - 2 * E) : lettering(word, inner, down || f === "small" ? room : Math.min(room, 72), down);
    const metaBlock = Column(M, { horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(8) }, dateLine, time);
    const yearLine = f === "large" ? spaced("WEEK " + weekNumber(today) + "  ·  DAY " + dayOfYear(today), 13, DIM) : null;
    const ground = Brush.verticalGradient([TOP, DEEP]);
    if (flat) return Surface({ color: ground, contentColor: INK }, Row(M.fillMaxSize().padding(E), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.SpaceEvenly }, body, metaBlock));
    return Surface({ color: ground, contentColor: INK },
      Column(M.fillMaxSize().padding(E), { horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.SpaceEvenly },
        body, metaBlock, withWeek ? week() : null, yearLine));
  },
};
