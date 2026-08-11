// Планировщик — виджет для Scriptable
// Читает события сегодняшнего дня из Календаря iPhone.
// Если у вас есть отдельный календарь "Планировщик" — виджет возьмёт только его.

const CAL_NAME = "Планировщик";   // название календаря; поставьте "" чтобы брать все
const MAX_ROWS = 4;               // сколько задач показывать в среднем виджете

// фирменная палитра
const BLUE    = new Color("#2E4C8C");
const RED     = new Color("#FA2D1A");
const SUNNY   = new Color("#F1C045");
const LACE    = new Color("#FFF3E1");
const NATURAL = new Color("#D6D0C5");

// ---------- данные ----------
async function loadEvents() {
  let cals = await Calendar.forEvents();
  let picked = CAL_NAME ? cals.filter(c => c.title === CAL_NAME) : cals;
  if (picked.length === 0) picked = cals;

  let events = await CalendarEvent.today(picked);
  return events
    .filter(e => !e.isAllDay || true)
    .sort((a, b) => a.startDate - b.startDate);
}

function hhmm(d) {
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}

function minutesLeft(d) {
  return Math.round((d - new Date()) / 60000);
}

function leftText(m) {
  if (m < 0) return "сейчас";
  if (m < 60) return "через " + m + " мин";
  const h = Math.floor(m / 60);
  return "через " + h + " ч";
}

// ---------- отрисовка ----------
function head(w, done, total) {
  const row = w.addStack();
  row.centerAlignContent();

  const t = row.addText("СЕГОДНЯ");
  t.font = Font.boldSystemFont(11);
  t.textColor = RED;

  row.addSpacer();

  const c = row.addText(done + "/" + total);
  c.font = Font.boldRoundedSystemFont(13);
  c.textColor = new Color("#FFFFFF", 0.85);
}

function taskRow(w, ev, small) {
  const row = w.addStack();
  row.centerAlignContent();
  row.spacing = 7;

  const past = ev.endDate < new Date();
  const soon = !past && minutesLeft(ev.startDate) <= 30;

  const dot = row.addStack();
  dot.size = new Size(6, 6);
  dot.cornerRadius = 3;
  dot.backgroundColor = past ? NATURAL : (soon ? RED : SUNNY);
  row.addSpacer(2);

  if (!ev.isAllDay) {
    const tm = row.addText(hhmm(ev.startDate));
    tm.font = Font.boldRoundedSystemFont(small ? 12 : 13);
    tm.textColor = past ? new Color("#FFFFFF", 0.45) : SUNNY;
  }

  const title = row.addText(ev.title);
  title.font = Font.mediumSystemFont(small ? 12 : 13);
  title.textColor = new Color("#FFFFFF", past ? 0.42 : 0.95);
  title.lineLimit = 1;
  row.addSpacer();
}

function emptyState(w) {
  w.addSpacer(6);
  const t = w.addText("Свободный день");
  t.font = Font.boldSystemFont(15);
  t.textColor = new Color("#FFFFFF", 0.9);
  const s = w.addText("Задач в календаре нет");
  s.font = Font.systemFont(11.5);
  s.textColor = new Color("#FFFFFF", 0.5);
}

async function build() {
  const events = await loadEvents();
  const now = new Date();
  const done = events.filter(e => e.endDate < now).length;
  const upcoming = events.filter(e => e.endDate >= now);

  const w = new ListWidget();
  w.backgroundColor = BLUE;
  w.setPadding(14, 15, 14, 15);

  const grad = new LinearGradient();
  grad.colors = [new Color("#3A5CA6"), BLUE];
  grad.locations = [0, 1];
  w.backgroundGradient = grad;

  const size = config.runsInWidget ? config.widgetFamily : "medium";
  const small = size === "small";

  head(w, done, events.length);
  w.addSpacer(small ? 8 : 10);

  if (events.length === 0) {
    emptyState(w);
    w.url = "";
    return w;
  }

  if (small) {
    const next = upcoming[0];
    if (next) {
      if (!next.isAllDay) {
        const tm = w.addText(hhmm(next.startDate));
        tm.font = Font.boldRoundedSystemFont(26);
        tm.textColor = SUNNY;
      }
      const t = w.addText(next.title);
      t.font = Font.mediumSystemFont(13);
      t.textColor = Color.white();
      t.lineLimit = 2;
      w.addSpacer(4);
      const l = w.addText(leftText(minutesLeft(next.startDate)));
      l.font = Font.systemFont(11.5);
      l.textColor = new Color("#FFFFFF", 0.55);
    } else {
      const t = w.addText("Всё на сегодня закрыто");
      t.font = Font.mediumSystemFont(13);
      t.textColor = new Color("#FFFFFF", 0.8);
    }
  } else {
    const rows = (upcoming.length ? upcoming : events).slice(0, MAX_ROWS);
    rows.forEach((ev, i) => {
      taskRow(w, ev, false);
      if (i < rows.length - 1) w.addSpacer(7);
    });
    const rest = (upcoming.length ? upcoming : events).length - rows.length;
    if (rest > 0) {
      w.addSpacer(7);
      const more = w.addText("и ещё " + rest);
      more.font = Font.systemFont(11);
      more.textColor = new Color("#FFFFFF", 0.45);
    }
  }

  w.addSpacer();
  return w;
}

const widget = await build();

// адрес вашего планировщика — виджет откроет его по нажатию
widget.url = "https://planirovka.vercel.app";

if (config.runsInWidget) {
  Script.setWidget(widget);
} else {
  widget.presentMedium();
}
Script.complete();
