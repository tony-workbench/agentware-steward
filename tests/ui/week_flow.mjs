// The demo, step by step, on the real page code against a live sandbox server (tests/test_week_page.py
// starts it): play the week, drag a meeting to another day and out of the building, Undo a letter in
// the air, ring the bell and answer BOOK, then STOP with a letter in the air.
// Usage: node week_flow.mjs APP_JS BASE_URL. Prints one line per check; exits 1 if any failed.
import { at, loadPage } from "./dom.mjs";

const [appJs, base] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const failed = [];
function check(ok, what) { console.log((ok ? "ok   " : "FAIL ") + what); if (!ok) failed.push(what); }

const p = await loadPage(appJs, base);
const posts = () => p.calls.filter((c) => c.method === "POST");
const text = (el, cls) => el.all().filter((e) => e.classList.contains(cls)).map((e) => e.textContent);
const figures = () => p.week.layers.people.kids.map((g) => ({ g, name: text(g, "bld-name")[0], time: text(g, "bld-time")[0], id: g.dataset.id, ...at(g) }));
const fig = (name) => figures().find((f) => f.name === name);
const dayAt = (f) => f && p.roomDays().find((d) => { const r = p.roomBox(d); return f.x >= r.x && f.x < r.x + r.w && f.y >= r.y && f.y < r.y + r.h; });
const centre = (day) => { const r = p.roomBox(day); return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; };
const letters = () => p.week.layers.air.kids.map((g) => ({ g, label: text(g, "bld-summary")[0], word: text(g, "bld-mark")[0], undo: g.all().find((e) => e.classList.contains("bld-undo")) }));
const letter = (label) => letters().find((l) => l.label === label);
async function until(ok, ms = 30000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { await p.pollStatus(); await p.pollWeek(); if (ok()) return true; await sleep(250); }
  return false;
}
async function drag(f, to) {
  f.g.dispatch("pointerdown", { clientX: f.x, clientY: f.y });
  f.g.dispatch("pointermove", { clientX: (f.x + to.x) / 2, clientY: (f.y + to.y) / 2 });
  f.g.dispatch("pointermove", { clientX: to.x, clientY: to.y });
  f.g.dispatch("pointerup", { clientX: to.x, clientY: to.y });
  await sleep(300);
}
function stat(label) {
  const box = p.ids["week-stats"].all();
  const i = box.findIndex((e) => e.classList.contains("stat-l") && e.textContent === label);
  const n = box.slice(0, i).reverse().find((e) => e.classList.contains("stat-n"));
  return n ? n.textContent : null;
}
function button(root, label) { return root.all().find((e) => e.tag === "button" && (e.textContent === label || (e.dataset && e.dataset.answer === label))); }

await sleep(300);
await p.pollStatus();
await p.renderWeek();

// 1. Playing the week: Sam waits at the bell, then the whole week plays to the live calendar.
const sam = p.week.beats.findIndex((b) => b.pile === "asked_owner" && /Sam/.test(b.who));
p.showStep(sam + 1, false);
await sleep(20);
check(p.week.layers.door.all().some((e) => e.classList.contains("bld-who") && e.textContent === "Sam"), "Sam waits at the bell while Steward asks you");
p.week.speed = 40;
p.ids["week-play"].onclick();
check(p.week.playing && p.ids["week-play"].textContent === "Pause", "Play starts the week, and the button becomes Pause");
check(await until(() => p.week.live, 20000), "the week plays to the end and the building shows the calendar now");
check(stat("emails at the door") === "22" && stat("bounced off the shield") === "3" && stat("sent to a sender it stopped") === "0",
  "the counters end at 22 at the door, 3 bounced, 0 sent to a stopped sender");
check(stat("meetings on the calendar") === "8" && ["Lee", "Alex", "Morgan", "Taylor"].every((n) => dayAt(fig(n)) === "2026-12-07"),
  "8 meetings, with Lee, Alex, Morgan and Taylor on Monday next week");

// 2. A past day takes no drop; Lee dragged to Wednesday and Alex out of the building ask for exactly that.
await drag(fig("Morgan"), centre("2026-12-01"));
check(!posts().some((c) => c.path.startsWith("/api/v1/calendar/")), "a meeting dropped on a past day sends nothing");
const lee = fig("Lee"), alex = fig("Alex");
await drag(lee, centre("2026-12-09"));
check(posts().some((c) => c.path === `/api/v1/calendar/${lee.id}/move` && c.body && c.body.day === "2026-12-09"), "dragging Lee to Wednesday asks to move it to 2026-12-09");
await drag(alex, { x: 1080, y: 120 });
check(posts().some((c) => c.path === `/api/v1/calendar/${alex.id}/cancel`), "dragging Alex out of the building asks to cancel it");
check(await until(() => /^\d+s$/.test((letter("To Lee: moved") || {}).word || "") && (letter("To Alex: cancelled") || {}).undo),
  "both letters hang in the air with a countdown and Undo");
check(fig("Lee") && fig("Lee").time === "changing…", "Lee shows changing… while the letter waits");

// 3. Undo catches Lee's letter; Alex's goes, and Alex leaves the building.
letter("To Lee: moved").undo.dispatch("click");
await sleep(200);
check(posts().some((c) => /^\/api\/v1\/outbox\/[\w-]+\/cancel$/.test(c.path)), "Undo cancels that one send");
check(await until(() => (letter("To Lee: moved") || {}).word === "not sent" && dayAt(fig("Lee")) === "2026-12-07"), "Lee's letter is not sent and Lee stays on Monday");
check(await until(() => (letter("To Alex: cancelled") || {}).word === "sent" && !fig("Alex")), "Alex's letter goes and Alex leaves the building");

// 4. The bell: a stranger writes, Steward asks you at the door, you answer BOOK, the meeting appears.
check(!p.ids["week-ring"].hidden, "Ring the bell is shown in the sandbox demo");
p.ids["week-ring"].onclick();
await sleep(300);
check(posts().some((c) => c.path === "/api/v1/demo/visitor"), "Ring the bell has a stranger write to you");
const bell = p.ids["week-bell"];
check(await until(() => !bell.hidden && button(bell, "BOOK")), "Steward asks you at the door, with BOOK, PROPOSE and IGNORE");
check(["PROPOSE", "IGNORE", "NEVER"].every((o) => button(bell, o)) && /Robin Vale rang the bell/.test(bell.textContent) && /Tue Dec 8, 11 AM/.test(bell.textContent),
  "the question says who rang and the time they asked for");
check(button(bell, "Approve this conversation") && button(bell, "Only this once") && button(bell, "Decline") && /In your Gmail conversation with Robin Vale/.test(bell.textContent)
  && /reply in that thread to [\w.@-]+ only/.test(bell.textContent) && /Up to 3 rounds/.test(bell.textContent),
  "the approval slip names the conversation, the one person and the limits, with plain buttons");
check(/Steward wants to send an email\. Allow\?/.test(bell.textContent), "the demo shows the generic approval beside Steward's slip");
check(p.week.layers.door.all().some((e) => e.classList.contains("bld-who") && e.textContent === "Robin") && /Robin is at the door/.test(p.ids["week-caption"].textContent),
  "Robin waits at the bell and the caption says so");
await button(bell, "BOOK").onclick();
check(posts().some((c) => /^\/api\/v1\/questions\/[\w-]+\/answer$/.test(c.path) && c.body.answer === "BOOK") && /You answered BOOK/.test(bell.textContent),
  "BOOK is sent once and the card says so");
check(await until(() => letter("To Robin: booked")), "the booking flies out as a letter to Robin");
check(await until(() => dayAt(fig("Robin")) === "2026-12-08" && bell.hidden), "Robin appears on Tuesday and the bell is quiet again");

// 5. STOP with a letter in the air: dark, not sent, Taylor stays where it was.
await drag(fig("Taylor"), centre("2026-12-10"));
check(await until(() => (letter("To Taylor: moved") || {}).undo), "Taylor's move hangs in the air");
await p.ids.stop.onclick();
check(await until(() => p.week.svg.classList.contains("dark") && (letter("To Taylor: moved") || {}).word === "not sent", 10000), "STOP puts the lights out and the letter is not sent");
check(/^Stopped\./.test(p.ids["week-caption"].textContent) && dayAt(fig("Taylor")) === "2026-12-07", "the caption says stopped and Taylor stays on Monday");
await p.ids.resume.onclick();
check(await until(() => !p.week.svg.classList.contains("dark"), 10000), "Resume turns the lights back on");

const allowed = [/^\/api\/v1\/calendar\/[\w-]+\/(move|cancel)$/, /^\/api\/v1\/outbox\/[\w-]+\/cancel$/, /^\/api\/v1\/questions\/[\w-]+\/answer$/,
  /^\/api\/v1\/demo\/visitor$/, /^\/api\/v1\/(stop|resume)$/];
check(posts().every((c) => allowed.some((r) => r.test(c.path))), "the page sends nothing but those requests");
check(p.alerts.length === 0, "no error popped up");
console.log(failed.length ? `${failed.length} failed` : "all passed");
process.exit(failed.length ? 1 : 0);
