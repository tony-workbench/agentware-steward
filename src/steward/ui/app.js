// Steward monitor: eight screens over the local API. No framework, no build step, nothing fetched
// from anywhere but this server. Every value from an email or a trace is put on the page with
// textContent, never as HTML, so an email cannot inject markup or script into the page.
"use strict";

const TOKEN = document.querySelector('meta[name="steward-token"]').content;
const TABS = ["week", "keys", "overview", "live", "mail", "meetings", "safety", "runs"];
const LANES = {
  meeting_request: ["meeting request", "blue"], negotiation: ["negotiation", "blue"],
  meeting_change: ["meeting change", "blue"], follow_up: ["follow-up", "blue"],
  action_needed: ["needs you", "amber"], suspicious: ["suspicious", "red"], fyi: ["filed", "grey"],
};
const OUTCOMES = {
  "meeting booked": "green", "meeting changed": "green", replied: "green", filed: "grey",
  "asked you": "amber", "left for you": "amber", "waiting to send": "amber", undone: "grey", held: "red",
};

// ---- The page's own words
//
// Every word the page writes itself, in English. Words in index.html carry data-i18n="key"
// (data-i18n-ph for a placeholder, data-i18n-title, data-i18n-aria) and are filled in by applyLang().
// Values the server writes (lanes, outcomes, states, breaker names) go through V(); emails and the
// trace stay as they were written.
const I18N = {
  logo_sub: "unattended Gmail and Calendar agent",
  next_run: "next run", mode: "mode", approvals_phone: "Approvals (phone)",
  run_now: "Run now", resume: "Resume", stop: "STOP",
  model_title: "Settings", model_close: "Done", ai_group: "AI service", ai_service: "Service", ai_address: "Address", ai_model: "Model",
  ai_key: "API key (leave empty for a local model)", ai_prefix: "System prompt prefix (/no_think turns off thinking for SmolLM3/Qwen3)",
  ai_openai: "OpenAI-compatible (local MLX / Ollama / OpenAI)", ai_rules: "AI features off (built-in rules)", ai_check: "Check Connection & Save",
  ai_lede: "Steward sorts each email with the service you set here; only the email goes to it. The default is the built-in rules on this computer, with no key. Whatever sorts it, the code guards decide what may go out.",
  ai_note: "The key stays on this computer: stored encrypted, shown again only as its last four characters, never written to the log.",
  ai_env_key: "No key is saved here: the {name} key in .env is used.",
  ai_get: "No key yet? A free Gemini key: aistudio.google.com/apikey",
  ai_checking: "Checking…", ai_ok: "Connected and saved", ai_models: " · {n} models available",
  ai_ok_rules: "Saved: AI features off, the built-in rules sort your mail", ai_failed: "Connection failed: {why}",
  model_btn_rules: "AI service · built-in rules", model_btn_on: "AI service · {name}",
  model_btn_missing: "AI service · {name} · key missing",
  tabs_aria: "Screens",
  tab_week: "Your week", tab_keys: "Keys", tab_overview: "Overview", tab_live: "Live",
  tab_mail: "Mail", tab_meetings: "Meetings", tab_safety: "Safety", tab_runs: "Runs & audit",
  week_lede: "Back from a week off: 200 unread, the important ones buried among phishing, and six emails back and forth to book one 30-minute meeting. Here is the same week with Steward at the door.",
  play: "Play the week", pause: "Pause", scrub: "Step through the week",
  now_btn: "Now", ring: "Ring the bell",
  ring_title: "Sandbox demo: a stranger writes to you, as Sam did",
  week_caption: "Each email is a visitor at the door. Green ones are let in and the meeting appears in its day's room, yellow ones wait for you, red ones bounce off the shield.",
  week_help: "Drag a meeting next week to another day to move it, or out of the building to cancel it. Steward writes to the person and changes the calendar through the same guard, and the email waits 15 seconds in the air, where Undo or STOP still catches it. Every step is in the hash-chained trace under Runs & audit.",
  keys_title: "Approval for your inbox",
  keys_note: "Every reply goes into the Gmail conversation it answers, to that one person, with no cc, bcc or attachment. Mail sent through the Gmail API has no Gmail \"Undo send\", so each one waits 15 seconds in the outbox first, where Undo or STOP catches it.",
  keys_book: "Book without asking (keys.md)",
  th_who: "Who", th_until: "Until", th_state: "State", th_from: "From",
  keys_help: "\"Always for\" on a question adds a line here. Turning a key off takes effect from the next run. Edit keys.md by hand too: one address or @domain per line, \"until 2026-12-31\" optional.",
  never_title: "Never", permits_title: "One-time permits",
  th_permit: "Permit", th_answer: "Answer", th_when: "When",
  permits_help: "Each answer is a permit used once, within 10 minutes. A used, expired or refused permit is never used again.",
  tasks_title: "Tasks you approved",
  today: "Today", needs_you: "Needs you", worker: "Worker", kill_switch: "Kill switch",
  this_run: "This run", outbox_title: "Outbox (the undo window)",
  q_waiting: "Waiting to send", q_sent: "Sent", q_cancelled: "Undone or cancelled", q_failed: "Failed",
  steps_live: "Steps, as they happen", breakers: "Circuit breakers",
  th_breaker: "Breaker", th_now: "Now", th_trips: "Trips at",
  lane_label: "Lane", outcome_label: "Outcome", all: "all",
  mail_q: "sender or subject", mail_q_aria: "Search sender or subject",
  mail_pick: "Pick an email to see what Steward read, why it decided what it did, and every step it took.",
  calendar: "Calendar", prev_week: "‹ week", this_week: "this week", next_week: "week ›",
  chip_meeting: "meeting Steward booked", chip_hold: "time Steward is holding",
  negotiations: "Negotiations",
  safety_help1: "Stop from here, ",
  safety_help2: ", Ctrl-C, a STOP email from your own address, or any breaker. Every stop cancels what waits in the outbox.",
  blocks_by_rule: "Guard blocks by rule", kill_reports: "Kill reports",
  th_tripped_by: "Tripped by", th_why: "Why", th_stopped_in: "Stopped in",
  th_cancelled: "Cancelled before sending", th_done: "Already done",
  held_title: "Held as suspicious", refused_title: "Refused steps, breaker trips and stops",
  th_what: "What", th_rule: "Rule", th_detail: "Detail",
  runs_title: "Runs", runs_empty: "include runs that found no mail",
  th_started: "Started", th_result: "Result", th_emails: "Emails", th_blocked: "Blocked",
  th_cost: "Cost", th_chain: "Hash chain",
  run_pick1: "Pick a run to see its timeline. Each step is one line of the hash-chained trace; ",
  run_pick2: " verifies it.",
  api_changes: "Changes made through the API", th_request: "Request",
  footer_credit: " · layout after the Loki Mode dashboard (MIT) · ",
  last_updated: "Last updated: ",
  // dynamic text
  connecting: "connecting…", stopped_by: "stopped by {who}", stopped: "stopped",
  running: "running", watching: "watching (no worker in this server)",
  no_answer: "no answer from Steward", dry_run: " · dry run",
  banner_on: "Kill switch engaged", banner_by: " by {who}",
  banner_end: ". Nothing runs until you press Resume.",
  run_running: " · running", run_finished: " · finished", no_run: "no run yet",
  s_emails_read: "emails read", s_tool_calls: "tool calls", s_guard_blocks: "guard blocks",
  s_cost: "model cost", s_tokens: "tokens in / out",
  nothing_waiting: "Nothing waits to be sent. A reply sits here for 15 seconds before it goes, so you can still undo it.",
  none_sent: "Nothing sent yet in this run.",
  none_cancelled: "Nothing undone or cancelled.", none_failed: "No send failed.",
  undoing: "undoing…", undo: "Undo", tripped: " (tripped)", tripped_word: "tripped",
  nothing_yet: "Nothing yet: the steps appear here as Steward works.",
  s_handled: "emails handled", s_alone: "handled alone", s_asked: "asked you",
  s_left: "left for you", s_held: "held or blocked", s_booked: "meetings booked",
  s_replies: "replies sent", s_undone: "sends undone",
  nothing_needs: "Nothing needs you right now. Questions Steward asks and emails it leaves for you show up here.",
  kv_state: "state", kv_runs: "runs since start", kv_last_run: "last run",
  kv_next_run: "next run", kv_poll: "poll every", kv_failures: "failures in a row",
  kv_last_error: "last error", kv_database: "database", none_word: "none", in_sync: "in sync",
  last_run_line: "{status}, {n} emails, {when}",
  kv_engaged: "engaged", yes_by: "yes, by {who}", yes: "yes", no: "no",
  kv_reason: "reason", kv_last_trip: "last trip", never: "never", kv_within: "stopped within",
  kv_cancelled: "cancelled before sending", kv_by: "by", kv_since: "since",
  b_ONCE: "Only this once", b_BOOK: "Approve this conversation", b_PROPOSE: "Offer other times",
  b_IGNORE: "Decline", b_NEVER: "Never", b_ALWAYS: "Always for {who}",
  h_ONCE: "book the time they asked for if it is free, and nothing else",
  h_BOOK: "one task: book the time they asked for (or agree another) in this conversation and confirm it",
  h_PROPOSE: "reply with three free times", h_IGNORE: "leave it; nothing is sent",
  h_ALWAYS: "this task, and a key in keys.md so their next request is booked without asking",
  h_NEVER: "nothing is sent, and they go on your Never list",
  slip_n_emails: " ({n} emails from them so far)", slip_1_email: " (1 email from them so far)",
  slip_asked: " (they asked for {when})",
  slip_text: "In your Gmail conversation with {who}{n}: reply in that thread to {to} only. {do}{asked}, and put the meeting on your calendar. Up to {rounds} rounds, for {days} days. Never {never}.",
  steward_asks: "Steward asks you", asked_at: " · asked {when}", about_sender: " · about {who}",
  question: "question", answered_line: "Answered {o}. The next run carries it out, through the guard and the undo window.",
  or_reply: "or reply to the email Steward sent you",
  turn_off: "Turn off", env_title: "set in REPLY_ALLOWLIST in .env; change it there",
  until_d: "until {d}", no_end: "no end date",
  round_n: " (round {n})", stop_task: "Stop this task",
  task_sub: "{id} · opened {opened} · ends {ends} · permit {permit}",
  task_work: "Only in the Gmail conversation where {who} asked, only to {who}, up to {n} rounds. Anything else stops and asks you.",
  no_step: "No step taken under it yet: the next run acts on it.",
  k_sent: "sent for you", k_asked: "asked you", k_stopped: "stopped", k_undid: "you undid",
  no_key_needed: "No key needed: {list}.",
  key_needed: "A key needed for anything that leaves your mailbox or touches your calendar: {list}.",
  no_keys: "No standing keys: Steward asks you about everyone.",
  no_never: "Nobody on your Never list. Answering Never on a question adds the sender here.",
  keys_problem: "keys.md: could not read {p}",
  no_tasks: "No task approved yet. Approving a conversation on a question opens one here.",
  no_permits: "No permit used yet. Each answer you give becomes one here.",
  orig: " (as written)",
  trace_note: "Trace lines and email content (subjects, bodies, senders) are shown exactly as written.",
  task_goal: "Schedule one meeting with {who}{asked}",
  task_asked: " (they asked for {when})",
  no_subject: "(no subject)", blocked_r: "blocked: {r}", red_flags: "{n} red flags",
  n_emails: "{n} emails",
  no_emails: "No emails yet. They appear here once Steward has read your inbox.",
  gone: "That email is no longer in the database.",
  kv_from: "from", kv_to: "to", kv_reply_to: "reply-to", kv_date: "date",
  kv_lane: "lane", kv_outcome: "outcome", kv_model: "model", kv_read_in: "read in run",
  seen_n: " (seen {n} times)",
  plan_h: "Time to work on it (Plan Calendar)", plan_add: "Add to my calendar",
  plan_lede: "Suggested only. Adding puts the blocks still ahead and still free on your own calendar at the next run, with no guests and nobody notified.",
  plan_added: "Added to your calendar: {n} of {m}.", plan_wait: "Waiting for the next run to add them.",
  what_did: "What Steward did", why_h: "Why", red_h: "Red flags (any one keeps Steward from acting)",
  weak_h: "Weaker signals", attach_h: "Attachments and links",
  body_h: "The email, as stored in the trace (secrets redacted)", steps_h: "Every step, from the trace",
  held_for: "held for ", with_w: "with ",
  no_meetings_day: "free",
  no_negs: "No meeting requests yet. When someone asks for a meeting, the back and forth shows here.",
  kv_round: "round", kv_offered: "offered", kv_holding: "holding", kv_booked: "booked",
  kv_updated: "updated", round_w: "round {n}",
  no_blocks: "The guard has not had to refuse anything.", in_run: "in run {id}",
  no_stop: "No stop yet. Each stop, and what it caught, is reported here.",
  nothing_held: "Nothing held. Mail that looks like fraud is stopped here, unanswered.",
  no_events: "No step was refused, no breaker tripped, and nothing was stopped.",
  runs_count: "{n} of the {all} newest",
  no_runs: "No run has found mail yet. Tick the box to see every poll.",
  verified: "verified", broken: "BROKEN",
  kv_run: "run", kv_result: "result", kv_started: "started", kv_ended: "ended", kv_mode: "mode",
  kv_emails: "emails", kv_tokens: "tokens", tokens_line: "{i} in, {o} out", kv_cost: "cost",
  kv_code: "decision code", kv_chain: "hash chain", not_checked: "not checked yet",
  chain_ok: "verified against the run summary", chain_bad: "does not verify: {p}",
  kv_trace: "trace file", run_timeline: "Run timeline",
  steps_n: "{n} steps (tool calls folded into their results)",
  no_audit: "No changes through the API yet. Every button you press here is recorded.",
  your_calendar: "your calendar", fl_next: "next", fl_this: "this", fl_week: "week",
  shield: "shield", door: "door", for_you: "for you", filed_l: "filed",
  changing: "changing…",
  w_emails: "emails at the door", w_alone: "let in, handled alone", w_waited: "waited for you",
  w_bounced: "bounced off the shield", w_meetings: "meetings on the calendar",
  w_sent_held: "sent to a sender it stopped",
  w_now: "now", w_stopping: "stopping", w_sent: "sent", w_not_sent: "not sent",
  to_question: "To you: a question", to_digest: "To you: the digest", to_note: "To you: a note",
  to_who: "To {who}: {what}", l_cancelled: "cancelled", l_moved: "moved", l_booked: "booked",
  l_reply: "a reply",
  not_changed: "Steward did not change it: {d}", refused: "refused",
  cap_stopped: "Stopped. Nothing leaves, and the letters still in the air were not sent. Resume is at the top of the page.",
  cap_asking: "{who} is at the door and Steward is asking you. Answer above the building.",
  cap_now: "This is your calendar now. Drag a meeting next week to another day, or out of the building to cancel it.",
  someone: "someone",
  you_answered: "You answered {o}. Steward does it on its next run, through the same guard and the undo window.",
  rang: "{who} rang the bell", asking_because: "Steward is asking you because {why}.",
  generic: "A generic agent approval", generic_q: "Steward wants to send an email. Allow?",
  allow: "Allow", deny: "Deny", steward_approval: "Steward: approval for your inbox",
  building_aria: "Your week as a building", night: "Stopped. Nothing leaves.",
  writing: "{who} is writing to you: “{body}”",
  error: "Could not do that: {msg}",
};
const lang = "en";  // the page is in English only
function L(key, vars) {  // the page's own words, with {name} filled in
  const text = I18N[key] ?? key;
  return vars ? text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k] ?? "") : m)) : text;
}
const LOCALE = () => "en";

// Values the server writes are shown as the server wrote them.
function V(v) { return String(v ?? ""); }
// A tool's name on a chip ("add_label" reads "add label").
function toolName(t) { return String(t || "").replace("_", " "); }
// A task's goal (steward/grants.py writes "Schedule one meeting with … (they asked for …)").
function taskGoal(t) { return t.goal || ""; }
// Why Steward is asking you (steward/policy.py) and the sentence under the building (steward/store.py).
function whyLine(text) { return String(text || ""); }
function storyLine(text) { return String(text || ""); }
// A reason, a "; "-joined list of reasons and a note (several sentences) as pieces on the page.
function reasonPart(r) { return [String(r ?? ""), true]; }
function reasonList(text) { const t = String(text || "").trim(); return t ? [[t, true]] : []; }
function noteParts(text) { const s = String(text ?? "").trim(); return s ? [[s, true]] : []; }
function said(parts, sep) {
  const span = h("span", "");
  parts.forEach(([t], i) => { if (i && sep) span.append(sep); span.append(t); });
  return span;
}
const noteNode = (text) => said(noteParts(text), " ");
const reasonNode = (r) => said([reasonPart(r)]);
// What the API answers when it refuses (steward/api.py), as it wrote it.
function errText(e) { return String((e && e.message) || e || ""); }

const state = {
  tab: "week", live: { run: "", after: 0, events: [] }, status: null,
  mailPick: "", runPick: "", weekStart: startOfWeek(new Date()), weekAuto: true,
};

// ---- small helpers

const $ = (id) => document.getElementById(id);
function h(tag, cls, ...kids) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const k of kids) if (k !== null && k !== undefined && k !== false) e.append(k instanceof Node ? k : String(k));
  return e;
}
function clear(e, ...kids) { e.replaceChildren(...kids.filter((k) => k !== null && k !== undefined && k !== false && k !== "")); return e; }
function when(iso) {
  if (!iso) return "–";
  const d = new Date(iso);
  if (isNaN(d)) return String(iso);
  return d.toLocaleString(LOCALE(), { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}
function clock(iso) {
  const d = new Date(iso);
  return isNaN(d) ? "" : d.toLocaleTimeString(LOCALE(), { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}
function badge(text, tone) { return h("span", "badge " + (tone || ""), V(text)); }
function lane(l) { const [t, tone] = LANES[l] || [l || "–", "grey"]; return badge(t, tone); }
function empty(text) { return h("div", "empty", text); }
function kv(dl, pairs) {
  clear(dl);
  for (const [k, v] of pairs) dl.append(h("dt", "", k), h("dd", "", v === null || v === undefined || v === "" ? "–" : v));
}
function startOfWeek(d) {
  const s = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  s.setDate(s.getDate() - ((s.getDay() + 6) % 7));
  return s;
}
function banner(text) { const b = $("banner"); b.textContent = text || ""; b.hidden = !text; }

async function api(method, path, body) {
  const opts = { method, headers: { "X-Steward-Token": TOKEN }, cache: "no-store" };
  if (body !== undefined) { opts.headers["Content-Type"] = "application/json"; opts.body = JSON.stringify(body); }
  const r = await fetch(path, opts);
  const type = r.headers.get("Content-Type") || "";
  const data = type.includes("json") ? await r.json() : await r.text();
  if (!r.ok) throw new Error((data && data.error) || r.status + "");
  return data;
}
async function act(button, method, path, body, done) {
  button.disabled = true;
  try { const r = await api(method, path, body); if (done) done(r); }
  catch (e) { alert(errText(e)); }
  finally { button.disabled = false; refresh(); }
}

// ---- header: worker, kill switch, buttons (every 3 s)

async function pollStatus() {
  try {
    const s = await api("GET", "/api/v1/status");
    state.status = s;
    const w = s.worker || {}, ks = s.kill_switch || {};
    const engaged = !!ks.engaged;
    $("worker-dot").className = "status-dot " + (engaged ? "error" : !w.pid ? "active" : w.state === "running" ? "active"
      : w.state === "backing_off" ? "warning" : w.state === "idle" ? "active" : "");
    $("worker-text").textContent = engaged ? (ks.source ? L("stopped_by", { who: V(ks.source) }) : L("stopped"))
      : !w.pid ? (state.live.snapshot && state.live.snapshot.running ? L("running") : L("watching"))
      : V({ idle: "waiting", running: "running", backing_off: "backing off", paused: "paused" }[w.state] || w.state || "–");
    $("next-run").textContent = w.next_run_at ? clock(w.next_run_at) : "–";
    $("next-item").hidden = !w.next_run_at;
    $("mode").textContent = s.mode + (s.dry_run ? L("dry_run") : "") + " · " + s.llm;
    $("resume").hidden = !engaged;
    $("stop").disabled = engaged;
    $("run-now").hidden = !s.worker || !w.pid;
    $("run-now").disabled = engaged || w.state === "running";
    $("week-ring").hidden = !s.demo;  // the doorbell button exists only in the sandbox demo
    const said = engaged && s.alert && (["credential", "stopped"].includes(s.alert.kind)
      || (ks.reason && String(s.alert.message || "").includes(String(ks.reason))));  // the stop reason says it already
    const alert = s.alert && !said ? V(s.alert.message) : "";
    banner([engaged ? L("banner_on") + (ks.source ? L("banner_by", { who: V(ks.source) }) : "") + (ks.reason ? ": " + ks.reason : "")
      + L("banner_end") : "", alert].filter(Boolean).join(" "));
  } catch (e) {
    $("worker-dot").className = "status-dot error";
    $("worker-text").textContent = L("no_answer");
  }
}

// ---- live state of the newest run (every second; also the page's heartbeat)

async function pollLive() {
  try {
    const r = await fetch(`/api/state?after=${state.live.after}&run=${encodeURIComponent(state.live.run)}`, { cache: "no-store", headers: { "X-Steward-Token": TOKEN } });
    const s = await r.json();
    if (s.run_id !== state.live.run) { state.live.events = []; state.live.run = s.run_id; }
    state.live.events.push(...s.events);
    state.live.events = state.live.events.slice(-400);
    if (s.events.length) state.live.after = s.events[s.events.length - 1].seq;
    state.live.snapshot = s;
    if (state.tab === "live") renderLive(s);
    state.updatedAt = new Date();
    $("last-updated").textContent = L("last_updated") + state.updatedAt.toLocaleTimeString(LOCALE());
  } catch (e) { /* the header shows the server is gone */ }
}

function renderLive(s) {
  $("live-run").textContent = s.run_id ? s.run_id + (s.running ? L("run_running") : L("run_finished")) : L("no_run");
  const t = s.totals || {};
  stats($("live-stats"), [[L("s_emails_read"), t.emails], [L("s_tool_calls"), t.tool_calls], [L("s_guard_blocks"), t.blocked, t.blocked ? "bad" : ""],
    [L("s_cost"), "$" + Number(t.cost_usd || 0).toFixed(4)], [L("s_tokens"), (t.tokens_in || 0) + " / " + (t.tokens_out || 0)]]);
  const cols = { queued: [], sent: [], cancelled: [], failed: [] };
  for (const b of (s.queue || []).slice().reverse()) (cols[b.status] || cols.failed).push(b);
  for (const [key, id] of [["queued", "q-waiting"], ["sent", "q-sent"], ["cancelled", "q-cancelled"], ["failed", "q-failed"]]) {
    $(id + "-n").textContent = cols[key].length;
    const box = clear($(id));
    if (!cols[key].length) box.append(empty(L({ queued: "nothing_waiting", sent: "none_sent", cancelled: "none_cancelled", failed: "none_failed" }[key])));
    for (const b of cols[key].slice(0, 12)) {
      const head = h("div", "task-id", h("span", "", b.id));
      if (key === "queued") {
        const left = Math.max(0, Math.round((new Date(b.due_at) - Date.now()) / 1000));
        head.append(h("span", "countdown", b.cancel_requested ? L("undoing") : left + "s"));
        const undo = h("button", "btn btn-small", L("undo"));
        undo.disabled = b.cancel_requested;
        undo.onclick = () => act(undo, "POST", "/api/v1/outbox/" + encodeURIComponent(b.id) + "/cancel");
        box.append(h("div", "task-card", head, h("div", "task-desc", b.summary), undo));
      } else box.append(h("div", "task-card", head, h("div", "task-desc", b.summary)));
    }
  }
  timeline($("live-events"), state.live.events.slice().reverse().slice(0, 200), true);
  const tb = clear($("live-breakers").tBodies[0]);
  for (const b of s.breakers || []) {
    const tr = h("tr", b.tripped ? "tripped" : "", h("td", "", V(b.name) + (b.tripped ? L("tripped") : "")), h("td", "", V(b.now) || "–"), h("td", "", V(b.limit)));
    tb.append(tr);
  }
}

function kindClass(type) {
  return { guardrail_block: "block", breaker_trip: "stop", kill_switch: "stop", error: "error", cancelled: "block",
    sent: "send", queued: "send", llm_call: "think", decision: "think" }[type] || "";
}
function timeline(ol, events, live) {
  clear(ol);
  if (!events.length) { ol.append(h("li", "", h("span", "s muted", L("nothing_yet")))); return; }
  for (const e of events) {
    ol.append(h("li", kindClass(e.type), h("span", "t", clock(e.ts)), h("span", "k", e.type + (e.tool ? " · " + e.tool : "")),
      h("span", "s", (live ? "" : "#" + e.seq + " ") + (e.summary || "") + (e.rule ? " [" + e.rule + "]" : ""))));
  }
}
function stats(box, items) {
  clear(box);
  for (const [label, n, tone] of items) box.append(h("div", "stat " + (tone || ""), h("div", "stat-n", n ?? 0), h("div", "stat-l", label)));
}

// ---- overview

async function renderOverview() {
  const midnight = new Date(); midnight.setHours(0, 0, 0, 0);
  const [today, questions] = await Promise.all([
    api("GET", "/api/v1/emails?limit=1000&since=" + encodeURIComponent(midnight.toISOString())),
    api("GET", "/api/v1/questions?status=open"),
  ]);
  $("today-label").textContent = midnight.toLocaleDateString(LOCALE(), { weekday: "long", month: "long", day: "numeric" });
  const c = today.counts;
  stats($("today-stats"), [[L("s_handled"), c.emails], [L("s_alone"), c.handled_alone, "good"],
    [L("s_asked"), c.asked_owner, c.asked_owner ? "warn" : ""], [L("s_left"), c.left_for_owner, c.left_for_owner ? "warn" : ""],
    [L("s_held"), c.held, c.held ? "bad" : ""], [L("s_booked"), c.meetings_booked, "good"],
    [L("s_replies"), c.sent], [L("s_undone"), c.undone]]);
  const box = clear($("needs-you"));
  const qs = questions.questions || [];
  for (const q of qs) box.append(questionCard(q));
  const left = (await api("GET", "/api/v1/emails?limit=50")).emails.filter((e) => e.outcome === "left for you");
  for (const e of left.slice(0, 12)) {
    const card = mailCard(e);
    card.onclick = () => { state.mailPick = e.email_id; location.hash = "#mail"; };
    box.append(card);
  }
  $("needs-count").textContent = qs.length + left.length;
  if (!qs.length && !left.length) box.append(empty(L("nothing_needs")));
  const s = state.status || {}, w = s.worker || {}, ks = s.kill_switch || {}, kr = s.last_kill_report || {};
  kv($("worker-kv"), [[L("kv_state"), w.state ? V(w.state) : "–"], [L("kv_runs"), w.runs], [L("kv_last_run"), w.last_run && w.last_run.status
    ? L("last_run_line", { status: V(w.last_run.status), n: w.last_run.emails || 0, when: when(w.last_run.ended_at) }) : "–"],
    [L("kv_next_run"), w.next_run_at ? when(w.next_run_at) : "–"], [L("kv_poll"), w.poll_seconds ? w.poll_seconds + " s" : "–"],
    [L("kv_failures"), w.consecutive_failures ?? "–"], [L("kv_last_error"), w.last_error || L("none_word")],
    [L("kv_database"), w.database_error || L("in_sync")]]);
  kv($("kill-kv"), [[L("kv_engaged"), ks.engaged ? h("span", "bad", L("yes_by", { who: V(ks.source || "?") })) : h("span", "ok", L("no"))],
    [L("kv_reason"), ks.reason || "–"], [L("kv_last_trip"), kr.tripped_by ? V(kr.tripped_by) + " (" + (kr.reason || "") + ")" : L("never")],
    [L("kv_within"), kr.latency_ms !== undefined && kr.latency_ms !== null ? kr.latency_ms + " ms" : "–"],
    [L("kv_cancelled"), kr.cancelled_queued ? kr.cancelled_queued.length : "–"]]);
}

// The approval slip and its buttons, the same on Overview and at the bell. The slip is built by
// code from structured fields (who, which Gmail conversation, what time, the limits); the buttons
// send the words of the API: BOOK opens a task, ALWAYS adds a key, IGNORE says no, NEVER adds a Never key.
function buttonLabel(o, q) { return o === "ALWAYS" ? L("b_ALWAYS", { who: q.name || nameOf(q.sender) }) : I18N["b_" + o] ? L("b_" + o) : o; }
function aboutLine(q) { return q.about || ""; }  // "Steward question Q-…: subject"
function slipText(q) {
  const s = q.slip;
  if (!s) return aboutLine(q);
  const who = q.name ? q.name + " <" + s.with + ">" : s.with, n = q.exchanged || 0;
  const iso = (q.asks || []).map((t) => t && t.start).find(Boolean);
  return L("slip_text", { who, n: n ? (n === 1 ? L("slip_1_email") : L("slip_n_emails", { n })) : "", to: s.with, do: V(s.do),
    asked: s.asked_for ? L("slip_asked", { when: askedFor(s.asked_for, iso) }) : "", rounds: s.rounds, days: s.days, never: V(s.never) });
}
// "Thu Dec 10, 10 AM": the time asked for, as the server wrote it in the owner's time zone.
function askedFor(text) { return text || ""; }
function answerButtons(q, foot, done) {
  for (const o of q.options || []) {
    const b = h("button", "btn btn-small" + (o === "BOOK" ? " btn-primary" : ""), buttonLabel(o, q));
    b.title = o + (I18N["h_" + o] ? ": " + L("h_" + o) : "");
    b.dataset.answer = o;
    b.onclick = () => done(b, o);
    foot.append(b);
  }
}
function questionCard(q) {
  const card = h("div", "card",
    h("div", "card-head", h("div", "", h("div", "card-id", L("steward_asks")), h("div", "card-sub", q.qid + L("asked_at", { when: when(q.asked_at) })
      + (q.sender ? L("about_sender", { who: q.sender }) : ""))), badge(L("question"), "amber")),
    h("div", "card-work slip", slipText(q)));
  const foot = h("div", "card-foot");
  answerButtons(q, foot, (b, o) => act(b, "POST", "/api/v1/questions/" + encodeURIComponent(q.qid) + "/answer", { answer: o },
    () => clear(foot, h("span", "ok", L("answered_line", { o })))));
  foot.append(h("span", "muted", L("or_reply")));
  card.append(foot);
  return card;
}

// ---- keys: what Steward may do without asking, the tasks you approved, and the permits it used

function keyRow(k) {
  const off = h("button", "btn btn-small", L("turn_off"));
  if (k.source === ".env") { off.disabled = true; off.title = L("env_title"); }
  else off.onclick = () => act(off, "POST", "/api/v1/keys/off", { who: k.who }, refresh);
  return h("tr", "", h("td", "", k.who), h("td", "", k.until ? L("until_d", { d: k.until }) : L("no_end")),
    h("td", "", k.state === "on" ? h("span", "ok", V("on")) : h("span", "muted", V(k.state || "off"))),
    h("td", "muted", k.source || "keys.md"), h("td", "", k.state === "on" ? off : ""));
}
function taskCard(t) {
  const steps = (t.log || []).map((l) => (l.at || "").slice(5, 16).replace("T", " ") + "  " + toolName(l.tool) + " " + (l.to || "")
    + (l.round ? L("round_n", { n: l.round }) : "") + " · " + V(l.status) + (l.why ? ": " + reasonPart(l.why)[0] : ""));
  const stop = h("button", "btn btn-small btn-stop", L("stop_task"));
  stop.onclick = () => act(stop, "POST", "/api/v1/tasks/" + encodeURIComponent(t.id) + "/stop", undefined, refresh);
  return h("div", "card",
    h("div", "card-head", h("div", "", h("div", "card-id", taskGoal(t)), h("div", "card-sub", L("task_sub", { id: t.id, opened: when(t.opened_at),
      ends: (t.expires_at || "").slice(0, 10) || "–", permit: t.permit || "–" }))),
      badge(t.status, t.status === "active" ? "green" : "grey")),
    h("div", "card-work", L("task_work", { who: t.counterpart, n: t.max_rounds })),
    steps.length ? list(steps, "steps") : empty(L("no_step")),
    t.status === "active" ? h("div", "card-foot", stop) : null);
}
async function renderKeys() {
  const k = await api("GET", "/api/v1/keys"), tot = k.totals || {};
  stats($("keys-stats"), [[L("k_sent"), tot.sent_for_you, "green"], [L("k_asked"), tot.asked_you, "amber"],
    [L("k_stopped"), tot.stopped, "red"], [L("k_undid"), tot.you_undid, "grey"]]);
  const sep = ", ";
  clear($("keys-baseline"), list([L("no_key_needed", { list: (k.baseline || []).map(toolName).join(sep) }),
    L("key_needed", { list: (k.needs_key || []).map(toolName).join(sep) })]));
  const body = $("keys-table").querySelector("tbody");
  clear(body, ...(k.keys || []).map(keyRow));
  if (!(k.keys || []).length) body.append(h("tr", "", h("td", "muted", L("no_keys"))));
  clear($("keys-never"), (k.never || []).length ? list(k.never.map((n) => n.who)) : empty(L("no_never")));
  clear($("keys-problems"), ...(k.problems || []).map((p) => h("div", "bad", L("keys_problem", { p }))));
  $("tasks-count").textContent = (k.tasks || []).filter((t) => t.status === "active").length;
  clear($("keys-tasks"), ...((k.tasks || []).length ? k.tasks.map(taskCard) : [empty(L("no_tasks"))]));
  const pb = $("keys-permits").querySelector("tbody");
  clear(pb, ...(k.permits || []).map((p) => h("tr", "", h("td", "", p.id), h("td", "", V(p.answer || "")),
    h("td", "", V(p.status || "")), h("td", "muted", when(p.at)))));
  if (!(k.permits || []).length) pb.append(h("tr", "", h("td", "muted", L("no_permits"))));
}

// ---- mail

function mailCard(e) {
  const card = h("div", "card pick" + (state.mailPick === e.email_id ? " on" : ""),
    h("div", "card-head", h("div", "", h("div", "card-id", e.subject || L("no_subject")),
      h("div", "card-sub", (e.from_name ? e.from_name + " <" + e.sender + ">" : e.sender) + " · " + when(e.date || e.ts))), lane(e.lane)),
    h("div", "card-work", e.note ? noteNode(e.note) : said(reasonList((e.reasons || []).join("; ")))));
  const foot = h("div", "card-foot", badge(e.outcome, OUTCOMES[e.outcome]));
  const seen = new Set();
  for (const a of e.actions || []) {
    if (a.tool === "mark_processed" || seen.has(a.tool + a.status)) continue;
    seen.add(a.tool + a.status);
    foot.append(h("span", "chip " + (a.status === "done" ? "done" : "bad"), toolName(a.tool) + (a.status === "done" ? "" : " · " + V(a.status))));
  }
  for (const r of e.blocked || []) foot.append(h("span", "chip bad", L("blocked_r", { r: "" }), reasonNode(r)));
  if ((e.hard || []).length) foot.append(h("span", "chip bad", L("red_flags", { n: e.hard.length })));
  card.append(foot);
  return card;
}

async function renderMail() {
  const q = $("mail-q").value.trim(), l = $("mail-lane").value, o = $("mail-outcome").value;
  const data = await api("GET", "/api/v1/emails?limit=300" + (l ? "&lane=" + l : "") + (q ? "&q=" + encodeURIComponent(q) : ""));
  fillSelect($("mail-lane"), Object.keys(LANES), (k) => V(LANES[k][0]));
  fillSelect($("mail-outcome"), Object.keys(OUTCOMES), (k) => V(k));
  const rows = data.emails.filter((e) => !o || e.outcome === o);
  $("mail-count").textContent = L("n_emails", { n: rows.length });
  const box = clear($("mail-list"));
  if (!rows.length) box.append(empty(L("no_emails")));
  for (const e of rows) {
    const card = mailCard(e);
    card.onclick = () => { state.mailPick = e.email_id; renderMail(); };
    box.append(card);
  }
  if (!state.mailPick && rows.length) state.mailPick = rows[0].email_id;
  if (state.mailPick) await renderMailDetail(state.mailPick);
}

function fillSelect(sel, keys, label) {
  if (sel.options && sel.options.length > 1 && sel.dataset.lang === lang) return;
  const keep = sel.value, all = h("option", "", L("all"));
  all.value = "";
  clear(sel, all);
  for (const k of keys) { const opt = h("option", "", label(k)); opt.value = k; sel.append(opt); }
  sel.value = keep;
  sel.dataset.lang = lang;
}

async function renderMailDetail(id) {
  const box = $("mail-detail");
  let d;
  try { d = await api("GET", "/api/v1/emails/" + encodeURIComponent(id)); }
  catch (e) { clear(box, empty(L("gone"))); return; }
  const e = d.email, m = d.message;
  const dl = h("dl", "kv");
  kv(dl, [[L("kv_from"), (m.from_name ? m.from_name + " " : "") + "<" + m.from_addr + ">"], [L("kv_to"), (m.to || []).join(", ")],
    [L("kv_reply_to"), (m.reply_to || []).join(", ") || "–"], [L("kv_date"), when(m.date)], [L("kv_lane"), lane(e.lane)],
    [L("kv_outcome"), badge(e.outcome, OUTCOMES[e.outcome])], [L("kv_model"), e.model ? e.model + (e.cost_usd ? ", $" + e.cost_usd.toFixed(4) : "") : "–"],
    [L("kv_read_in"), e.run_id + (d.seen > 1 ? L("seen_n", { n: d.seen }) : "")]]);
  const parts = [h("div", "card-head", h("div", "card-id", m.subject || L("no_subject")), lane(e.lane)), dl];
  parts.push(h("h4", "", L("what_did")), h("p", "card-work", e.note ? noteNode(e.note) : "–"));
  const plan = await api("GET", "/api/v1/plan-suggestions?email_id=" + encodeURIComponent(id)).catch(() => ({ suggestions: [] }));
  for (const p of plan.suggestions || []) parts.push(...planCard(p));
  if ((e.reasons || []).length) parts.push(h("h4", "", L("why_h")), list(e.reasons.map(reasonNode), "reasons"));
  if ((e.hard || []).length) parts.push(h("h4", "", L("red_h")), list(e.hard.map(reasonNode), "reasons hard"));
  if ((e.soft || []).length) parts.push(h("h4", "", L("weak_h")), list(e.soft.map(reasonNode), "reasons"));
  if ((m.attachments || []).length || (m.links || []).length)
    parts.push(h("h4", "", L("attach_h")), list([...(m.attachments || []).map((a) => typeof a === "string" ? a : a.name || JSON.stringify(a)),
      ...(m.links || []).map(String)], "reasons"));
  parts.push(h("h4", "", L("body_h")), h("div", "mailbody", m.body_text || ""));
  const ol = h("ol", "timeline");
  timeline(ol, d.events, false);
  parts.push(h("h4", "", L("steps_h")), h("p", "muted", L("trace_note")), ol);
  clear(box, ...parts);
}
// A Plan Calendar suggestion for this email (steward/planlink.py): its blocks, and one button that adds them.
function planCard(p) {
  // The times are the owner's own clock as written ("2026-12-01T10:00:00-08:00"): show that day and time as is.
  const day = (iso) => new Date(String(iso).slice(0, 10) + "T12:00:00Z").toLocaleDateString(LOCALE(),
    { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
  const at = (b) => day(b.start) + ", " + String(b.start).slice(11, 16) + "–" + String(b.end).slice(11, 16);
  const out = [h("h4", "", L("plan_h")), list((p.blocks || []).map((b) => b.title + ": " + at(b)), "reasons")];
  if (p.status === "added") out.push(h("p", "card-work", L("plan_added", { n: (p.added || []).length, m: (p.blocks || []).length })
    + (p.detail ? " " + p.detail : "")));
  else if (p.waiting) out.push(h("p", "card-work", L("plan_wait")));
  else {
    const add = h("button", "btn btn-small", L("plan_add"));
    add.onclick = () => act(add, "POST", "/api/v1/plan-suggestions/" + encodeURIComponent(p.id) + "/add", undefined,
      () => { add.replaceWith(h("span", "muted", L("plan_wait"))); });
    out.push(h("p", "muted", L("plan_lede") + (p.detail ? " " + p.detail : "")), add);
  }
  return out;
}
function list(items, cls) { const ul = h("ul", cls); for (const i of items) ul.append(h("li", "", i)); return ul; }

// ---- meetings

async function renderMeetings() {
  const [cal, negs] = await Promise.all([api("GET", "/api/v1/calendar"), api("GET", "/api/v1/negotiations")]);
  if (state.weekAuto && cal.calendar.length) {  // first look: open on the week of the booking nearest to now
    state.weekAuto = false;
    const near = cal.calendar.reduce((a, c) => Math.abs(new Date(c.start) - Date.now()) < Math.abs(new Date(a.start) - Date.now()) ? c : a);
    state.weekStart = startOfWeek(new Date(near.start));
  }
  const start = state.weekStart, end = new Date(start); end.setDate(end.getDate() + 7);
  $("cal-range").textContent = start.toLocaleDateString(LOCALE(), { month: "short", day: "numeric" }) + " – "
    + new Date(end - 1).toLocaleDateString(LOCALE(), { month: "short", day: "numeric" });
  const week = clear($("cal-week"));
  const today = new Date().toDateString();
  for (let i = 0; i < 7; i++) {
    const day = new Date(start); day.setDate(day.getDate() + i);
    const col = h("div", "day" + (day.toDateString() === today ? " today" : ""),
      h("div", "day-h", day.toLocaleDateString(LOCALE(), { weekday: "short", month: "short", day: "numeric" })));
    const items = cal.calendar.filter((c) => new Date(c.start).toDateString() === day.toDateString());
    for (const c of items) {
      const off = c.kind === "meeting" && c.state && c.state !== "active";
      col.append(h("div", "slot " + c.kind + (off ? " off" : ""),
        h("b", "", new Date(c.start).toLocaleTimeString(LOCALE(), { hour: "numeric", minute: "2-digit" }) + " – "
          + new Date(c.end).toLocaleTimeString(LOCALE(), { hour: "numeric", minute: "2-digit" })),
        c.title || "", h("div", "", (c.kind === "hold" ? L("held_for") : L("with_w")) + (c.with || "?") + (off ? " (" + V(c.state) + ")" : ""))));
    }
    if (!items.length) col.append(empty(L("no_meetings_day")));
    week.append(col);
  }
  const box = clear($("negotiations"));
  $("neg-count").textContent = negs.negotiations.length;
  if (!negs.negotiations.length) box.append(empty(L("no_negs")));
  const tones = { confirmed: "green", closed: "grey", held: "amber", proposed: "amber", new: "blue", declined: "red", expired: "grey", cancelled: "grey" };
  for (const n of negs.negotiations) {
    const offers = (n.offers || []).map((o) => when(typeof o === "string" ? o : o.start));
    const holds = (n.holds || []).map((o) => when(o.start));
    const dl = h("dl", "kv");
    const sep = ", ";
    kv(dl, [[L("kv_round"), n.round], [L("kv_offered"), offers.join(sep) || "–"], [L("kv_holding"), holds.join(sep) || L("none_word")],
      [L("kv_booked"), n.confirmed_start ? when(n.confirmed_start) : "–"], [L("kv_outcome"), n.outcome ? V(n.outcome) : "–"], [L("kv_updated"), when(n.updated_at)]]);
    const card = h("div", "card pick", h("div", "card-head", h("div", "", h("div", "card-id", n.subject || n.nid), h("div", "card-sub", n.sender + " · " + n.nid)),
      badge(n.state, tones[n.state])), dl);
    const hist = h("ol", "timeline"); hist.hidden = true;
    card.append(hist);
    card.onclick = async () => {
      if (!hist.hidden) { hist.hidden = true; return; }
      const one = await api("GET", "/api/v1/negotiations/" + encodeURIComponent(n.nid));
      clear(hist);
      for (const step of one.negotiation.history || []) {
        hist.append(h("li", "", h("span", "t", clock(step.at)), h("span", "k", V(step.state)),
          h("span", "s", [step.event ? V(step.event) : "", step.round !== undefined ? L("round_w", { n: step.round }) : "", step.start ? when(step.start) : "",
            step.outcome ? V(step.outcome) : "", step.reason ? reasonPart(step.reason)[0] : ""].filter(Boolean).join(" · "))));
      }
      hist.hidden = false;
    };
    box.append(card);
  }
}

// ---- safety

async function renderSafety() {
  const s = await api("GET", "/api/v1/safety");
  const ks = s.kill_switch;
  kv($("safety-kill"), [[L("kv_engaged"), ks.engaged ? h("span", "bad", L("yes")) : h("span", "ok", L("no"))], [L("kv_by"), ks.source ? V(ks.source) : "–"],
    [L("kv_reason"), ks.reason || "–"], [L("kv_since"), ks.at ? when(ks.at) : "–"]]);
  const rules = clear($("safety-rules"));
  const entries = Object.entries(s.blocks_by_rule || {});
  const top = Math.max(1, ...entries.map(([, n]) => n));
  if (!entries.length) rules.append(empty(L("no_blocks")));
  for (const [rule, n] of entries) {
    const bar = h("div", "bar"); bar.style.width = Math.round((n / top) * 100) + "%";
    rules.append(h("div", "bar-row", h("span", "", rule), h("div", "", bar), h("span", "num", n)));
  }
  $("safety-breakers-run").textContent = s.breakers_run ? L("in_run", { id: s.breakers_run }) : "";
  const tb = clear($("safety-breakers").tBodies[0]);
  for (const b of s.breakers) tb.append(h("tr", b.tripped ? "tripped" : "", h("td", "", V(b.name)), h("td", "", V(b.now) || "–"),
    h("td", "", V(b.limit)), h("td", "", b.tripped ? L("tripped_word") : "")));
  const rb = clear($("safety-reports").tBodies[0]);
  if (!s.kill_reports.length) rb.append(h("tr", "", h("td", "muted", L("no_stop"))));
  for (const r of s.kill_reports) rb.append(h("tr", "", h("td", "", when(r.at)), h("td", "", V(r.tripped_by)), h("td", "", r.reason || "–"),
    h("td", "num", r.latency_ms !== undefined && r.latency_ms !== null ? r.latency_ms + " ms" : "–"),
    h("td", "", (r.cancelled || []).length ? r.cancelled.join("; ") : L("none_word")), h("td", "num", (r.already_done || []).length)));
  $("held-count").textContent = s.held.length;
  const held = clear($("safety-held"));
  if (!s.held.length) held.append(empty(L("nothing_held")));
  for (const e of s.held) {
    const card = mailCard(e);
    card.onclick = () => { state.mailPick = e.email_id; location.hash = "#mail"; };
    held.append(card);
  }
  const ev = [...s.blocks, ...s.breaker_trips, ...s.stops].sort((a, b) => (a.ts < b.ts ? 1 : -1)).slice(0, 100);
  const eb = clear($("safety-events").tBodies[0]);
  if (!ev.length) eb.append(h("tr", "", h("td", "muted", L("no_events"))));
  for (const e of ev) eb.append(h("tr", "", h("td", "", when(e.ts)), h("td", "", e.type.replace("_", " ")), h("td", "", e.rule || "–"), h("td", "", e.summary || "")));
}

// ---- runs and audit

async function renderRuns() {
  const [runs, audit] = await Promise.all([api("GET", "/api/v1/runs?limit=500"), api("GET", "/api/v1/audit?limit=100")]);
  const all = $("runs-empty").checked;
  const shown = runs.runs.filter((r) => all || r.emails || r.blocked || (r.status && r.status !== "ok") || !r.ended_at);
  $("runs-count").textContent = L("runs_count", { n: shown.length, all: runs.runs.length });
  const tb = clear($("runs").tBodies[0]);
  if (!shown.length) tb.append(h("tr", "", h("td", "muted", L("no_runs"))));
  if (!state.runPick && shown.length) state.runPick = shown[0].run_id;
  for (const r of shown) {
    const chain = r.chain_ok === null ? h("span", "muted", r.status === "running" ? L("running") : "–")
      : r.chain_ok ? h("span", "ok", L("verified")) : h("span", "bad", L("broken"));
    const tr = h("tr", r.run_id === state.runPick ? "on" : "", h("td", "", when(r.started_at)),
      h("td", "", badge(r.status || "running", { ok: "green", killed: "red", error: "red", cost_cap: "amber" }[r.status] || "blue")),
      h("td", "num", r.emails), h("td", "num", r.blocked), h("td", "num", "$" + Number(r.cost_usd || 0).toFixed(4)), h("td", "", chain));
    tr.onclick = () => { state.runPick = r.run_id; renderRuns(); };
    tb.append(tr);
  }
  if (state.runPick) {
    const d = await api("GET", "/api/v1/runs/" + encodeURIComponent(state.runPick) + "?limit=2000");
    const r = d.run, dl = h("dl", "kv");
    kv(dl, [[L("kv_run"), r.run_id], [L("kv_result"), V(r.status || "running")], [L("kv_started"), when(r.started_at)], [L("kv_ended"), when(r.ended_at)],
      [L("kv_mode"), (r.mode || "–") + " · " + (r.llm || "–")], [L("kv_emails"), r.emails], [L("kv_tokens"), L("tokens_line", { i: r.tokens_in ?? 0, o: r.tokens_out ?? 0 })],
      [L("kv_cost"), "$" + Number(r.cost_usd || 0).toFixed(6)], [L("kv_code"), r.decision_code ? r.decision_code.slice(0, 16) + "…" : "–"],
      [L("kv_chain"), r.chain_ok === null ? L("not_checked") : r.chain_ok ? h("span", "ok", L("chain_ok"))
        : h("span", "bad", L("chain_bad", { p: (r.chain_problems || []).join("; ") }))], [L("kv_trace"), r.trace_file]]);
    const ol = h("ol", "timeline");
    timeline(ol, d.events.filter((e) => e.type !== "tool_call"), false);
    clear($("run-detail"), h("div", "card-title", L("run_timeline")), dl, h("h4", "", L("steps_n", { n: d.events.length })),
      h("p", "muted", L("trace_note")), ol);
  }
  const ab = clear($("audit").tBodies[0]);
  if (!audit.audit.length) ab.append(h("tr", "", h("td", "muted", L("no_audit"))));
  for (const a of audit.audit) {
    const res = (a.detail && a.detail.result) || {};
    ab.append(h("tr", "", h("td", "", when(a.at)), h("td", "", a.method + " " + a.path),
      h("td", a.status >= 400 ? "bad" : "ok", a.status), h("td", "", (res.error ? errText(res.error) : "") || res.message || (a.detail && a.detail.body && a.detail.body.answer) || "")));
  }
}

// ---- your week: a small building whose rooms are days
//
// Ten rooms, two floors: this week below, next week above. A seated figure is a meeting, a
// dashed one is a time Steward is holding. Each email is a visitor at the door: green ones go
// in, yellow ones wait at the bell for you, red ones bounce off the shield. "Play the week"
// replays /api/v1/story; "Now" shows the live calendar, where a meeting next week can be dragged
// to another day (POST /api/v1/calendar/{id}/move) or out of the building (…/cancel). The email
// that follows hangs in the air for the undo window; STOP puts the lights out and it never goes.

const SVGNS = "http://www.w3.org/2000/svg";
const B = { left: 180, right: 1000, room: 164, floors: [170, 380], height: 200, street: 590 };
const week = {
  story: null, beats: [], step: 0, today: "", playing: false, speed: 1, timer: 0, live: false, svg: null,
  layers: {}, outbox: [], requests: {}, cal: [], open: [], names: {}, lastDay: "", seen: new Set(), drag: null,
  answered: {},  // qid → the answer sent from the door, until the question closes
};

function s(tag, attrs, ...kids) {
  const e = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs || {})) if (v !== undefined && v !== null) e.setAttribute(k, v);
  for (const k of kids) if (k !== null && k !== undefined && k !== false) e.append(typeof k === "object" ? k : String(k));
  return e;
}
const dayOf = (iso) => String(iso || "").slice(0, 10);
function minutesOf(iso) { const t = String(iso || "").replace(" ", "T"); return +t.slice(11, 13) * 60 + +t.slice(14, 16); }
function hm(min) {
  const h = Math.floor(min / 60), m = min % 60;
  return (h % 12 || 12) + (m ? ":" + String(m).padStart(2, "0") : "") + (h < 12 ? "a" : "p");
}
function addDays(day, n) { const d = new Date(day + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function dayLabel(day) {
  const d = new Date(day + "T12:00:00Z");
  return d.toLocaleDateString(LOCALE(), { weekday: "short", timeZone: "UTC" }) + " " + d.getUTCDate();
}
// The ten rooms: Monday to Friday of the story's first week and of the week after it.
function roomDays() {
  const first = week.beats.length ? dayOf(week.beats[0].at) : dayOf(new Date().toISOString());
  const d = new Date(first + "T12:00:00Z"), monday = addDays(first, -((d.getUTCDay() + 6) % 7));
  return [0, 1, 2, 3, 4, 7, 8, 9, 10, 11].map((n) => addDays(monday, n));
}
function roomBox(day) {
  const i = roomDays().indexOf(day);
  if (i < 0) return null;
  const floor = i < 5 ? 1 : 0, col = i % 5;
  const past = week.live ? day <= week.lastDay : day < week.today;
  return { x: B.left + col * B.room, y: B.floors[floor], w: B.room, h: B.height, day, past, today: !week.live && day === week.today };
}
function roomAt(x, y) {
  if (x < B.left || x >= B.right) return null;
  const floor = B.floors.findIndex((top) => y >= top && y < top + B.height);
  if (floor < 0) return null;
  return roomDays()[(floor === 1 ? 0 : 5) + Math.floor((x - B.left) / B.room)];
}

// What the building shows after the first n beats: who sits in which room, who waits at the door.
function fold(n) {
  const m = { items: {}, waiting: [], tray: 0, filed: 0, stopped: [], digests: 0, beat: null,
    count: { emails: 0, alone: 0, asked: 0, left: 0, held: 0, meetings: 0 } };
  for (const b of week.beats.slice(0, n)) {
    m.beat = b;
    for (const c of b.calendar || []) {
      if (c.op === "hold") m.items[c.event_id] = { kind: "hold", who: c.who, day: c.day, min: minutesOf(c.start) };
      else if (c.op === "book") {
        for (const [id, it] of Object.entries(m.items)) if (it.kind === "hold" && it.who === c.who && it.day === c.day
          && it.min === minutesOf(c.start)) delete m.items[id];
        m.items[c.event_id] = { kind: "meeting", who: c.who, day: c.day, min: minutesOf(c.start) };
      } else if (c.op === "release" || c.op === "cancel") delete m.items[c.event_id];
      else if (c.op === "move" && m.items[c.event_id]) Object.assign(m.items[c.event_id], { day: c.day, min: minutesOf(c.start) });
    }
    if (b.kind === "email") {
      m.count.emails++;
      if (b.pile === "handled_alone") m.count.alone++;
      else if (b.pile === "asked_owner") { m.count.asked++; m.waiting.push({ who: b.first || b.who, text: b.text }); }
      else if (b.pile === "left_for_owner") { m.count.left++; m.tray++; }
      else if (b.pile === "held") { m.count.held++; m.stopped.push(b.who); }
      if (b.lane === "fyi") m.filed++;
    } else if (b.kind === "answer") m.waiting = m.waiting.filter((w) => w.who !== b.who);
    else if (b.kind === "digest") m.digests++;
  }
  m.count.meetings = Object.values(m.items).filter((it) => it.kind === "meeting").length;
  return m;
}

// The live calendar in the same shape, from /api/v1/calendar.
function liveItems() {
  const out = {};
  for (const c of week.cal) {
    const active = c.kind === "meeting" ? c.state === "active" : ["new", "held", "proposed"].includes(c.state);
    if (!active || !c.event_id) continue;
    out[c.event_id] = { kind: c.kind, who: nameOf(c.with), day: dayOf(String(c.start).replace(" ", "T")),
      min: minutesOf(c.start), id: c.event_id };
  }
  return out;
}

// A doll's house seen a little from the right: every room is open at the front, so you look in at its
// back wall, side walls and floor; the building has a side, a roof with a slope and a shadow on the street.
const D = { x: 22, y: -16 };  // how far the building goes back, up and to the right
function drawStatic(svg) {
  const g = s("g", { class: "bld-static" });
  const top = B.floors[0] - 6, bottom = B.floors[1] + B.height + 6, xl = B.left - 8, R = B.right + 8;
  const apex = (B.left + B.right) / 2, peak = top - 72;
  g.append(s("rect", { class: "bld-sky", x: 0, y: 0, width: 1100, height: B.street }));
  g.append(s("rect", { class: "bld-street", x: 0, y: B.street, width: 1100, height: 50 }));
  g.append(s("polygon", { class: "bld-ground", points: `${xl},${B.street} ${R + D.x},${B.street} ${R + D.x + 60},${B.street + 30} ${xl + 50},${B.street + 30}` }));
  // the side of the building and the slope of the roof behind the front
  g.append(s("polygon", { class: "bld-side-face", points: `${R},${top} ${R + D.x},${top + D.y} ${R + D.x},${bottom + D.y} ${R},${bottom}` }));
  g.append(s("polygon", { class: "bld-roof-side", points: `${apex},${peak} ${apex + D.x},${peak + D.y} ${B.right + 20 + D.x},${top + D.y} ${B.right + 20},${top}` }));
  g.append(s("polygon", { class: "bld-roof", points: `${B.left - 20},${top} ${apex},${peak} ${B.right + 20},${top}` }));
  g.append(s("rect", { class: "bld-eave", x: B.left - 20, y: top - 2, width: B.right - B.left + 40, height: 6 }));
  g.append(s("text", { class: "bld-roof-t", x: apex, y: top - 18, "text-anchor": "middle" }, L("your_calendar")));
  g.append(s("rect", { class: "bld-wall", x: xl, y: top, width: R - xl, height: bottom - top }));
  for (const [i, ft] of B.floors.entries()) {
    g.append(s("text", { class: "bld-floor-t", x: B.left - 14, y: ft + 24, "text-anchor": "end" }, i === 0 ? L("fl_next") : L("fl_this")));
    g.append(s("text", { class: "bld-floor-t", x: B.left - 14, y: ft + 38, "text-anchor": "end" }, L("fl_week")));
  }
  for (const day of roomDays()) {
    const r = roomBox(day), a = { l: r.x + 6, r: r.x + r.w - 6, t: r.y + 6, b: r.y + r.h - 6 };
    const k = { l: r.x + 26, r: r.x + r.w - 26, t: r.y + 26, b: r.y + 92 };  // the back wall, further in
    const room = s("g", { class: "bld-room", "data-day": day });
    room.append(s("rect", { class: "bld-back", x: k.l, y: k.t, width: k.r - k.l, height: k.b - k.t }));
    room.append(s("polygon", { class: "bld-ceil", points: `${a.l},${a.t} ${a.r},${a.t} ${k.r},${k.t} ${k.l},${k.t}` }));
    room.append(s("polygon", { class: "bld-side l", points: `${a.l},${a.t} ${k.l},${k.t} ${k.l},${k.b} ${a.l},${a.b}` }));
    room.append(s("polygon", { class: "bld-side r", points: `${a.r},${a.t} ${k.r},${k.t} ${k.r},${k.b} ${a.r},${a.b}` }));
    room.append(s("polygon", { class: "bld-floor", points: `${k.l},${k.b} ${k.r},${k.b} ${a.r},${a.b} ${a.l},${a.b}` }));
    room.append(s("rect", { class: "bld-window", x: k.r - 44, y: k.t + 10, width: 34, height: 22, rx: 3 }));
    room.append(s("line", { class: "bld-sill", x1: k.r - 47, y1: k.t + 33, x2: k.r - 7, y2: k.t + 33 }));
    room.append(s("text", { class: "bld-day", x: k.l + 8, y: k.t + 20 }, dayLabel(day)));
    g.append(room);
  }
  // The door, its bell and the shield in front of it, then your tray and the filing cabinet.
  g.append(s("rect", { class: "bld-step", x: 112, y: 586, width: 68, height: 6, rx: 2 }));
  g.append(s("rect", { class: "bld-door", x: 120, y: 500, width: 52, height: 86, rx: 4 }));
  g.append(s("circle", { class: "bld-bell", cx: 160, cy: 540, r: 5 }));
  g.append(s("path", { class: "bld-shield", d: "M 70 500 l 26 10 v 30 q 0 26 -26 42 q -26 -16 -26 -42 v -30 z" }));
  g.append(s("text", { class: "bld-label", x: 70, y: 606, "text-anchor": "middle" }, L("shield")));
  g.append(s("text", { class: "bld-label", x: 146, y: 606, "text-anchor": "middle" }, L("door")));
  g.append(s("rect", { class: "bld-tray", x: 1040, y: 520, width: 54, height: 46, rx: 6 }));
  g.append(s("text", { class: "bld-label", x: 1067, y: 584, "text-anchor": "middle" }, L("for_you")));
  g.append(s("rect", { class: "bld-cabinet", x: 1044, y: 430, width: 46, height: 64, rx: 4 }));
  g.append(s("text", { class: "bld-label", x: 1067, y: 510, "text-anchor": "middle" }, L("filed_l")));
  svg.append(g);
}

function figure(it, i, r, live) {
  // three at the back of the room, a little smaller, and three at the front
  const col = i % 3, row = Math.floor(i / 3);
  const x = r.x + 38 + col * 44, y = r.y + (row ? 176 : 110);  // the front row's time stays above the floor's edge
  const busy = live && changing(it.id), drag = live && it.kind === "meeting" && !r.past && !busy;
  const g = s("g", { class: "bld-fig " + it.kind + (drag ? " drag" : "") + (busy ? " pending" : ""),
    transform: `translate(${x} ${y})` + (row ? "" : " scale(0.92)") });
  g.append(s("ellipse", { class: "bld-shadow", cx: 2, cy: 1, rx: 12, ry: 3 }));
  g.append(s("circle", { class: "bld-head", cx: 0, cy: -26, r: 7 }));
  g.append(s("path", { class: "bld-body", d: "M -10 0 q 0 -16 10 -16 q 10 0 10 16 z" }));
  g.append(s("text", { class: "bld-name", x: 0, y: -38, "text-anchor": "middle" }, it.who));
  g.append(s("text", { class: "bld-time", x: 0, y: 12, "text-anchor": "middle" }, busy ? L("changing") : hm(it.min)));
  if (drag) {
    g.dataset.id = it.id;
    g.addEventListener("pointerdown", startDrag);
  }
  return g;
}

function drawModel(m, items) {
  const layer = week.layers;
  week.svg.classList.toggle("dark", !!(state.status && state.status.kill_switch && state.status.kill_switch.engaged));
  layer.people.replaceChildren();
  const byDay = {};
  for (const [id, it] of Object.entries(items)) (byDay[it.day] = byDay[it.day] || []).push({ ...it, id: it.id || id });
  for (const day of roomDays()) {
    const r = roomBox(day), list = (byDay[day] || []).sort((a, b) => a.min - b.min);
    const room = week.svg.querySelector(`.bld-room[data-day="${day}"]`);
    if (room) { room.classList.toggle("past", r.past); room.classList.toggle("today", r.today); }
    list.slice(0, 6).forEach((it, i) => layer.people.append(figure(it, i, r, week.live)));
  }
  layer.door.replaceChildren();
  m.waiting.forEach((w, i) => {
    const g = letter(110, 458 - i * 40, "amber" + (w.qid ? " ask" : ""), w.who, "?");
    if (w.qid) g.addEventListener("click", () => { const b = $("week-bell"); if (b.scrollIntoView) b.scrollIntoView({ block: "nearest" }); });
    layer.door.append(g);
  });
  m.stopped.forEach((who, i) => layer.door.append(s("g", { class: "bld-bounced", transform: `translate(${16 + (i % 2) * 22} ${555 + Math.floor(i / 2) * 14})` },
    s("rect", { width: 18, height: 12, rx: 2 }), s("path", { d: "M 3 2 l 12 8 M 15 2 l -12 8" }))));
  if (m.tray) layer.door.append(s("text", { class: "bld-count", x: 1067, y: 549, "text-anchor": "middle" }, m.tray));
  if (m.filed) layer.door.append(s("text", { class: "bld-count", x: 1067, y: 468, "text-anchor": "middle" }, m.filed));
  const c = m.count;
  stats($("week-stats"), [[L("w_emails"), c.emails], [L("w_alone"), c.alone, "good"],
    [L("w_waited"), c.asked + c.left, c.asked + c.left ? "warn" : ""], [L("w_bounced"), c.held, c.held ? "bad" : ""],
    [L("w_meetings"), Object.values(items).filter((it) => it.kind === "meeting").length], [L("w_sent_held"), week.story && week.story.totals ? week.story.totals.sent_to_held_senders : 0, "good"]]);
}

function letter(x, y, tone, who, mark) {
  return s("g", { class: "bld-letter " + tone, transform: `translate(${x} ${y})` },
    s("rect", { width: 34, height: 24, rx: 3 }), s("path", { d: "M 0 0 l 17 13 l 17 -13" }),
    mark ? s("text", { class: "bld-mark", x: 40, y: 17 }, mark) : null,
    who ? s("text", { class: "bld-who", x: 17, y: -6, "text-anchor": "middle" }, who) : null);
}

// One visitor walking up for the beat being played: where it goes depends on what Steward did.
function visitor(b) {
  const tone = { handled_alone: "green", asked_owner: "amber", left_for_owner: "amber", held: "red" }[b.pile] || (b.kind === "answer" ? "green" : "grey");
  const v = letter(0, 0, tone, b.first || b.who);
  v.style.transform = "translate(-40px, 552px)";
  week.layers.fly.append(v);
  const room = (b.calendar || []).map((c) => roomBox(c.day)).find((r) => r);
  const stops = [[130, 552]];
  if (b.pile === "held") stops.push([72, 520], [20, 600]);
  else if (b.pile === "asked_owner") stops.push([110, 458]);
  else if (b.pile === "left_for_owner" || b.kind === "digest") stops.push([1050, 530]);
  else if (b.lane === "fyi") stops.push([1050, 444]);
  else if (room) stops.push([room.x + room.w / 2 - 17, room.y + 100]);
  else if (b.kind === "follow_up") stops.splice(0, 1, [600, 300], [-60, 120]);
  const each = 900 / week.speed / stops.length;
  v.style.transition = `transform ${each}ms ease-in-out, opacity 300ms`;
  stops.forEach(([x, y], i) => setTimeout(() => { v.style.transform = `translate(${x}px, ${y}px)`; }, 30 + i * each));
  setTimeout(() => { v.style.opacity = "0"; setTimeout(() => v.remove(), 400); }, 60 + stops.length * each);
}

function showStep(n, animate) {
  week.step = Math.max(0, Math.min(n, week.beats.length));
  const m = fold(week.step), b = m.beat;
  week.today = b ? b.day : "";
  $("week-scrub").value = week.step;
  $("week-clock").textContent = b ? dayLabel(b.day) + ", " + b.time : "";
  $("week-caption").textContent = b ? storyLine(b.text) : $("week-caption").textContent;
  if (b && animate) visitor(b);
  setTimeout(() => drawModel(m, m.items), animate ? 700 / week.speed : 0);
}

function tick() {
  if (!week.playing) return;
  if (week.step >= week.beats.length) { stopPlaying(); goLive(); return; }
  week.live = false;
  showStep(week.step + 1, true);
  week.timer = setTimeout(tick, 1000 / week.speed);
}
function stopPlaying() { week.playing = false; clearTimeout(week.timer); $("week-play").textContent = L("play"); }

async function goLive() {
  week.live = true;
  $("week-clock").textContent = L("w_now");
  await pollWeek();
}

// Letters in the air: what the outbox is holding, with the seconds left before it sends.
function drawAir() {
  const air = week.layers.air;
  air.replaceChildren();
  const recent = (o) => Date.now() - new Date(o.due_at) < 120000;  // what was in the air in the last two minutes
  const show = week.outbox.filter((o) => week.seen.has(o.id) || (o.status !== "sent" && recent(o))).slice(0, 5);
  show.forEach((o, i) => {
    const left = Math.max(0, Math.round((new Date(o.due_at) - Date.now()) / 1000));
    const tone = o.status === "queued" ? (o.cancel_requested ? "grey" : "white") : o.status === "sent" ? "green" : "grey";
    const word = o.status === "queued" ? (o.cancel_requested ? L("w_stopping") : left + "s") : o.status === "sent" ? L("w_sent") : L("w_not_sent");
    const g = letter([250, 400, 700, 850, 100][i], 10, tone, "", word);  // one row above the roof, clear of its peak
    g.append(s("text", { class: "bld-summary", x: 0, y: 44 }, letterLabel(o.summary)));
    if (o.status === "queued" && !o.cancel_requested) {
      const undo = s("text", { class: "bld-undo", x: 0, y: 60 }, L("undo"));
      undo.addEventListener("click", () => api("POST", "/api/v1/outbox/" + encodeURIComponent(o.id) + "/cancel").then(pollWeek, toast));
      g.append(undo);
    }
    air.append(g);
  });
}

// "update_event <id> to …; send_reply to lee@example.com" → "To Lee: moved"
function letterLabel(summary) {
  const text = String(summary || ""), to = (text.match(/send_reply to (\S+)/) || [])[1] || "";
  if (text.startsWith("ask_owner")) return L("to_question");
  if (text.startsWith("send_to_owner")) return text.includes("digest") ? L("to_digest") : L("to_note");
  const what = text.includes("delete_event") ? "l_cancelled" : text.includes("update_event") ? "l_moved" : text.includes("create_event") ? "l_booked" : "l_reply";
  return to ? L("to_who", { who: nameOf(to), what: L(what) }) : text.slice(0, 26);
}
function changing(id) {
  return week.requests[id] || week.outbox.some((o) => o.status === "queued" && !o.cancel_requested && String(o.summary || "").includes(id));
}

function toast(e) {
  const t = $("week-toast");
  t.hidden = false;  // shown first, so screen readers announce the text
  t.textContent = e instanceof Error ? errText(e) : String(e);
  clearTimeout(t.timer);
  t.timer = setTimeout(() => { t.hidden = true; }, 6000);
}

async function pollWeek() {
  if (!week.live || !week.svg) return;
  const [cal, out, req, qs] = await Promise.all([api("GET", "/api/v1/calendar"), api("GET", "/api/v1/outbox"),
    api("GET", "/api/v1/requests"), api("GET", "/api/v1/questions?status=open")]);
  week.cal = cal.calendar;
  week.outbox = out.outbox;
  week.requests = {};
  for (const r of req.requests) {
    if (r.status === "pending") week.requests[r.event_id] = r;
    else if (!week.seenRequests) continue;
    else if (!week.seenRequests.has(r.id)) {
      if (r.status === "refused") toast(L("not_changed", { d: r.detail || L("refused") }));
      week.seenRequests.add(r.id);
    }
  }
  if (!week.seenRequests) week.seenRequests = new Set(req.requests.map((r) => r.id));
  for (const o of week.outbox) if (o.status === "queued") week.seen.add(o.id);
  const m = fold(week.beats.length), open = qs.questions || [];
  for (const qid of Object.keys(week.answered)) if (!open.some((q) => q.qid === qid)) delete week.answered[qid];
  m.waiting = open.map((q) => ({ who: nameOf(q.sender), text: q.about, qid: q.qid }));
  drawModel(m, liveItems());
  drawAir();
  drawBell(open);
  const stopped = !!(state.status && state.status.kill_switch && state.status.kill_switch.engaged);
  const asking = open.filter((q) => !week.answered[q.qid]);
  $("week-caption").textContent = stopped ? L("cap_stopped")
    : asking.length ? L("cap_asking", { who: nameOf(asking[0].sender) }) : L("cap_now");
}

// The doorbell: what Steward is waiting to hear from you, answered here (POST /api/v1/questions/{qid}/answer).
// What each button does is in I18N under h_ONCE, h_BOOK and so on.
function nameOf(addr) {
  const a = String(addr || "").toLowerCase(), n = a.split("@")[0] || L("someone");
  return week.names[a] || n.charAt(0).toUpperCase() + n.slice(1);
}
function drawBell(open) {
  const box = $("week-bell"), sig = lang + "|" + open.map((q) => q.qid + ":" + (week.answered[q.qid] || "")).join(",");
  if (box.dataset.sig === sig) return;  // redrawn only when it changes, so a button is not swapped under the pointer
  box.dataset.sig = sig;
  box.hidden = !open.length;
  box.replaceChildren(...open.map(bellCard));
}
function bellCard(q) {
  const done = week.answered[q.qid], foot = h("div", "card-foot");
  if (done) foot.append(h("span", "ok", L("you_answered", { o: done })));
  else answerButtons(q, foot, async (b, o) => {
    b.disabled = true;
    try { await api("POST", "/api/v1/questions/" + encodeURIComponent(q.qid) + "/answer", { answer: o }); week.answered[q.qid] = o; }
    catch (e) { toast(e); b.disabled = false; }
    await pollWeek();
  });
  const card = h("div", "card bell-card",
    h("div", "card-id", L("rang", { who: q.name || nameOf(q.sender) })),
    h("div", "card-work slip", slipText(q)),
    q.why ? h("div", "card-sub", L("asking_because", { why: whyLine(q.why) })) : null,
    h("div", "card-sub", q.sender + " · " + q.qid), foot);
  if (!(state.status && state.status.demo) || done) return card;
  // The sandbox demo shows what a generic agent approval would have asked instead.
  return h("div", "compare",
    h("div", "card compare-generic", h("div", "card-sub", L("generic")),
      h("div", "card-work", L("generic_q")),
      h("div", "card-foot", h("button", "btn btn-small", L("allow")), h("button", "btn btn-small", L("deny")))),
    h("div", "compare-steward", h("div", "card-sub", L("steward_approval")), card));
}

function startDrag(e) {
  const g = e.currentTarget, pt = toSvg(e);
  week.drag = { g, id: g.dataset.id, x0: pt.x, y0: pt.y, base: g.getAttribute("transform") };
  g.setPointerCapture(e.pointerId);
  g.classList.add("lifted");
  g.addEventListener("pointermove", moveDrag);
  g.addEventListener("pointerup", endDrag, { once: true });
  e.preventDefault();
}
function toSvg(e) {
  const p = week.svg.createSVGPoint();
  p.x = e.clientX; p.y = e.clientY;
  return p.matrixTransform(week.svg.getScreenCTM().inverse());
}
function moveDrag(e) {
  const d = week.drag, pt = toSvg(e);
  d.g.setAttribute("transform", d.base + ` translate(${pt.x - d.x0} ${pt.y - d.y0})`);
  const day = roomAt(pt.x, pt.y);
  for (const room of week.svg.querySelectorAll(".bld-room")) room.classList.toggle("drop", room.dataset.day === day && !roomBox(day).past);
  week.svg.classList.toggle("drop-out", !day && (pt.x < B.left - 8 || pt.x > B.right + 8 || pt.y < B.floors[0] - 80 || pt.y > B.street));
}
async function endDrag(e) {
  const d = week.drag, pt = toSvg(e);
  d.g.removeEventListener("pointermove", moveDrag);
  week.drag = null;
  for (const room of week.svg.querySelectorAll(".bld-room.drop")) room.classList.remove("drop");
  const out = week.svg.classList.contains("drop-out");
  week.svg.classList.remove("drop-out");
  const day = roomAt(pt.x, pt.y), from = (liveItems()[d.id] || {}).day;
  try {
    if (out) await api("POST", "/api/v1/calendar/" + encodeURIComponent(d.id) + "/cancel");
    else if (day && day !== from && !roomBox(day).past) await api("POST", "/api/v1/calendar/" + encodeURIComponent(d.id) + "/move", { day });
  } catch (err) { toast(err); }
  pollWeek();
}

function buildBuilding() {  // the building and its words; drawn again when the language changes
  week.svg = s("svg", { viewBox: "0 0 1100 640", class: "bld", role: "img", "aria-label": L("building_aria") });
  drawStatic(week.svg);
  for (const k of ["people", "door", "fly"]) week.svg.append(week.layers[k] = s("g", { class: "bld-" + k }));
  week.svg.append(s("rect", { class: "bld-night", x: 0, y: 0, width: 1100, height: 640 }));
  week.svg.append(s("text", { class: "bld-night-t", x: 590, y: 386, "text-anchor": "middle" }, L("night")));
  week.svg.append(week.layers.air = s("g", { class: "bld-air" }));  // above the dark, so you see what was caught
  clear($("week-stage"), week.svg);
}

async function renderWeek() {
  if (!week.story) {
    week.story = await api("GET", "/api/v1/story");
    week.beats = week.story.beats;
    for (const b of week.beats) if (b.addr) week.names[b.addr] = b.first || b.who;
    week.lastDay = week.beats.length ? dayOf(week.beats[week.beats.length - 1].at) : "";
    $("week-scrub").max = week.beats.length;
  }
  if (!week.svg) {
    buildBuilding();
    showStep(0, false);
    if (!week.beats.length) goLive();
    return;
  }
  if (week.live && !week.drag) await pollWeek();
}

$("week-play").onclick = () => {
  if (week.playing) { stopPlaying(); return; }
  if (week.step >= week.beats.length) week.step = 0;
  week.playing = true; week.live = false;
  $("week-play").textContent = L("pause");
  tick();
};
$("week-speed").onclick = () => { week.speed = week.speed >= 4 ? 1 : week.speed * 2; $("week-speed").textContent = week.speed + "×"; };
$("week-scrub").oninput = () => { stopPlaying(); week.live = false; showStep(+$("week-scrub").value, false); };
$("week-live").onclick = () => { stopPlaying(); week.step = week.beats.length; $("week-scrub").value = week.step; goLive(); };
$("week-ring").onclick = async () => {  // sandbox demo only: the next stranger writes to you
  const b = $("week-ring");
  b.disabled = true;
  try {
    const r = await api("POST", "/api/v1/demo/visitor");
    toast(L("writing", { who: r.who, body: r.body }));
    if (!week.live) { stopPlaying(); week.step = week.beats.length; $("week-scrub").value = week.step; await goLive(); }
  } catch (e) { toast(e); }
  setTimeout(() => { b.disabled = false; }, 1500);
};
setInterval(() => { if (state.tab === "week" && week.live && !week.drag) pollWeek().catch(() => {}); }, 1000);

// ---- screens and refresh

const RENDER = { week: renderWeek, keys: renderKeys, overview: renderOverview, live: () => state.live.snapshot && renderLive(state.live.snapshot),
  mail: renderMail, meetings: renderMeetings, safety: renderSafety, runs: renderRuns };
let busy = false, again = false;
async function refresh() {
  if (busy) { again = true; return; }  // a tab switched mid-render is drawn as soon as this one ends
  busy = true;
  try { await RENDER[state.tab](); }
  catch (e) { console.warn("screen " + state.tab + ": " + e.message); }  // tried again on the next tick
  finally { busy = false; if (again) { again = false; refresh(); } }
}
function show(tab) {
  state.tab = TABS.includes(tab) ? tab : "week";
  for (const t of TABS) $("screen-" + t).hidden = t !== state.tab;
  for (const a of document.querySelectorAll(".tabs a")) a.classList.toggle("on", a.dataset.tab === state.tab);
  refresh();
}

// ---- Settings › AI service, the same form as auday-replica's: Service, Address, Model, API key, System
// prompt prefix and one Check Connection & Save. The server sends a saved key back only as eight dots and
// its last four characters, and keeps the saved key when that masked value comes back unchanged.

const MODEL_NAMES = { "gemini-4-hydrogen": "Gemini 4 Hydrogen", "gemini-3.8-flash": "Gemini 3.8 Flash" };
const AI_FIELDS = { provider: "ai-provider", base_url: "ai-address", model: "ai-model", api_key: "ai-key", system_prefix: "ai-prefix" };
function modelName(m) { return m.provider === "mock" ? L("ai_rules") : MODEL_NAMES[m.model] || V(m.model); }
function fillAi(m) { for (const [k, id] of Object.entries(AI_FIELDS)) $(id).value = m[k] || ""; }
function collectAi() { const out = {}; for (const [k, id] of Object.entries(AI_FIELDS)) out[k] = $(id).value; return out; }
function showModel(m) {
  state.model = m;
  const on = m.provider !== "mock";
  $("model-dot").className = "model-dot" + (on ? (m.key_set ? " on" : " missing") : "");
  $("model-label").textContent = on ? L(m.key_set ? "model_btn_on" : "model_btn_missing", { name: modelName(m) }) : L("model_btn_rules");
  $("ai-env").hidden = !m.env_key;
  $("ai-env").textContent = m.env_key ? L("ai_env_key", { name: V(m.name) }) : "";
  $("ai-problem").hidden = !m.problem;
  $("ai-problem").textContent = m.problem ? V(m.problem) : "";
}
// The host and port of an address as typed ("" if it is not one): a saved key belongs to one service at one
// host and port, as the server keeps it ("host:port", the port written out even when it is the usual one).
function hostOf(address) {
  try { const u = new URL(String(address || "").trim()); return u.hostname.toLowerCase() + ":" + (u.port || (u.protocol === "https:" ? "443" : "80")); }
  catch (e) { return ""; }
}
// Answers can arrive out of order (the page's first load against a save a moment later): only the newest one is shown.
let modelSeq = 0;
async function loadModel() {
  const seq = ++modelSeq;
  try { const m = await api("GET", "/api/v1/model"); if (seq === modelSeq) showModel(m); return m; } catch (e) { return null; }
}
function aiResult(text, kind) { const r = $("ai-result"); r.textContent = text; r.className = "faint " + (kind || ""); }
function offerModels(models) {  // like the replica: the service's own model list on the Model field
  $("ai-models").replaceChildren(...(models || []).map((id) => { const o = document.createElement("option"); o.value = id; return o; }));
}
$("model-btn").onclick = async () => { aiResult(""); const m = await loadModel(); if (m) fillAi(m); $("model-dialog").showModal(); };
$("model-close").onclick = () => $("model-dialog").close();
$("model-dialog").addEventListener("close", () => { $("ai-key").value = ""; });
$("model-form").onsubmit = (e) => { e.preventDefault(); $("ai-check").click(); };
// A convenience: another service brings its usual address and model, unless you typed your own; going back
// to the saved service brings back what is saved. The key never moves with them: the field is emptied when
// the service changes, and the masked saved key when the address's host or port changes, so a key saved for one
// service is never sent to another (the server refuses it too).
$("ai-address").onchange = () => {
  const saved = state.model || {};
  if ($("ai-key").value.startsWith("•") && hostOf($("ai-address").value) !== hostOf(saved.base_url)) $("ai-key").value = "";
};
$("ai-provider").onchange = () => {
  aiResult("");
  const saved = state.model || {}, usual = saved.suggested || {}, p = $("ai-provider").value, next = usual[p] || {};
  if (p === "mock") { $("ai-key").value = saved.api_key || ""; return; }  // AI features off: the fields stay, the saved key is kept unused
  $("ai-key").value = "";
  for (const [name, id] of [["base_url", "ai-address"], ["model", "ai-model"]]) {
    const value = $(id).value, standard = !value || Object.values(usual).some((u) => (u[name] || "") === value);
    if (p === saved.provider) { if (standard) $(id).value = saved[name] || next[name] || ""; }
    else if (standard || value === saved[name]) $(id).value = next[name] || "";
  }
  if (p === saved.provider && hostOf($("ai-address").value) === hostOf(saved.base_url)) $("ai-key").value = saved.api_key || "";
};
$("ai-check").onclick = async () => {
  const b = $("ai-check"); b.disabled = true; aiResult(L("ai_checking"));
  try {
    const m = await api("POST", "/api/v1/model", collectAi());  // first save the form as it is
    modelSeq++;  // an older load still on its way must not paint over what was just saved
    showModel(m); fillAi(m);
    const r = await api("POST", "/api/v1/model/check");  // then one tiny request to the service
    if (r.off) { offerModels([]); aiResult(L("ai_ok_rules"), "ok"); }
    else if (!r.ok) {
      aiResult(L("ai_failed", { why: r.error || "no answer" }), "bad");
      if (r.error === m.problem) $("ai-problem").hidden = true;  // the result line has just said it: not twice
    }
    else {  // like the replica: offer the service's model list
      let list = {};
      try { list = await api("GET", "/api/v1/model/models"); } catch (e) { list = {}; }
      const models = Array.isArray(list.models) ? list.models : [];
      offerModels(models);
      aiResult(L("ai_ok") + (models.length ? L("ai_models", { n: models.length }) : ""), "ok");
    }
    pollStatus();
  } catch (e) { aiResult(L("ai_failed", { why: errText(e) }), "bad"); }
  finally { b.disabled = false; }
};

$("stop").onclick = () => act($("stop"), "POST", "/api/v1/stop", { reason: "stop button" }, pollStatus);
$("resume").onclick = () => act($("resume"), "POST", "/api/v1/resume", undefined, pollStatus);
$("run-now").onclick = () => act($("run-now"), "POST", "/api/v1/runs", undefined, pollStatus);
$("cal-prev").onclick = () => { state.weekAuto = false; state.weekStart.setDate(state.weekStart.getDate() - 7); refresh(); };
$("cal-next").onclick = () => { state.weekAuto = false; state.weekStart.setDate(state.weekStart.getDate() + 7); refresh(); };
$("cal-today").onclick = () => { state.weekAuto = false; state.weekStart = startOfWeek(new Date()); refresh(); };
let typing;
$("mail-q").oninput = () => { clearTimeout(typing); typing = setTimeout(refresh, 250); };
$("mail-lane").onchange = $("mail-outcome").onchange = () => { state.mailPick = ""; refresh(); };
$("runs-empty").onchange = () => { state.runPick = ""; refresh(); };
window.addEventListener("hashchange", () => show(location.hash.slice(1)));
document.addEventListener("keydown", (e) => {  // Shift+S stops Steward from anywhere on the page
  if (e.key === "S" && e.shiftKey && !["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement.tagName)) $("stop").click();
});

// The page's own words, filled in once.
function applyLang() {
  if (document.documentElement) document.documentElement.lang = "en";
  for (const e of document.querySelectorAll("[data-i18n]")) e.textContent = L(e.dataset.i18n);
  for (const e of document.querySelectorAll("[data-i18n-ph]")) e.placeholder = L(e.dataset.i18nPh);
  for (const e of document.querySelectorAll("[data-i18n-title]")) e.title = L(e.dataset.i18nTitle);
  for (const e of document.querySelectorAll("[data-i18n-aria]")) e.setAttribute("aria-label", L(e.dataset.i18nAria));
  $("week-play").textContent = L(week.playing ? "pause" : "play");
  if (!state.status) $("worker-text").textContent = L("connecting");
  $("last-updated").textContent = L("last_updated") + (state.updatedAt ? state.updatedAt.toLocaleTimeString(LOCALE()) : "–");
}
applyLang();
show(location.hash.slice(1));
pollStatus(); pollLive(); loadModel();
setInterval(pollStatus, 3000);
setInterval(pollLive, 1000);
setInterval(() => { if (state.tab !== "live") refresh(); }, 5000);
