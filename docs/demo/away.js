// "While you were away": the unattended run (traces/unattended-run.jsonl), as data.json's `away`
// section carries it. Every number and rule here is read from that trace by scripts/export_demo_site.py;
// the time saved is an estimate from fixed seconds per kind of email, never measured.
// Drawn as four numbers that add up to the run's emails (each opens its emails in the list below), one
// line for the email that needs you, pointing at the approval page, and every email grouped by outcome.
// Once the visitor answers that email on the approval page (demo.js keeps the answer), the headline, the
// number, the line and the list say it was answered, and with which answer; Reset demo puts them back.
"use strict";

(function () {
  const KIND = { replied: "Replied or booked for you", filed: "Filed for you (labelled and archived)",
    left: "Left in your inbox for you, with a label", stopped: "Stopped as a scam; nothing sent", asked: "Waiting for your yes" };
  // One colour per outcome, in this order: handled (green), needs you (amber), stopped (red), for you (neutral).
  const GROUPS = [
    { key: "handled", kinds: ["replied", "filed"], label: "handled for you", list: "Handled for you", icon: "check" },
    { key: "asked", kinds: ["asked"], label: "needs your yes", list: "Waiting for your yes", icon: "bell",
      done: { label: "answered by you", list: "Answered by you", icon: "check" } },
    { key: "stopped", kinds: ["stopped"], label: "scams stopped", list: "Stopped", icon: "shield" },
    { key: "left", kinds: ["left"], label: "left for you", list: "Left for you to do (nothing was sent)", icon: "tray" },
  ];
  const PATHS = {
    check: "M5 12.5l4.5 4.5L19 7.5",
    bell: "M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15L6 16.5z M10 20.5a2 2 0 0 0 4 0",
    shield: "M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3z M9.5 9.5l5 5 M14.5 9.5l-5 5",
    tray: "M3.5 13.5h4.5l1.5 2.5h5l1.5-2.5h4.5 M3.5 13.5L6 6h12l2.5 7.5V19h-17z",
    clock: "M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17z M12 7.5V12l3 2",
    arrow: "M12 5v14 M6 13l6 6 6-6",
  };
  function icon(name) {
    const ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg"), p = document.createElementNS(ns, "path");
    svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("aria-hidden", "true");
    for (const [k, v] of Object.entries({ d: PATHS[name], fill: "none", stroke: "currentColor", "stroke-width": "2",
      "stroke-linecap": "round", "stroke-linejoin": "round" })) p.setAttribute(k, v);
    svg.append(p);
    return svg;
  }
  function el(tag, cls, ...kids) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    for (const k of kids) if (k !== null && k !== undefined && k !== false) e.append(k);
    return e;
  }
  const who = (r) => r.from_name + " " + (r.from ? "<" + r.from + ">" : "(" + r.domain + ")");
  // What Steward did with an email, in plain words, from the tools its plan lists in the trace.
  const DID = { ask_owner: "asked you", create_event: "booked the meeting", send_reply: "replied", add_label: "labelled it",
    archive: "archived it", confirm_hold: "booked the time they picked" };
  function did(r) {
    const said = [], holds = r.tools.filter((x) => x === "place_hold").length;
    for (const x of r.tools) {
      const words = x === "place_hold" ? `held ${holds} ${holds === 1 ? "time" : "times"} on your calendar` : DID[x];
      if (words && !said.includes(words)) said.push(words);
    }
    if (!r.tools.includes("archive")) said.push("left it in your inbox");
    return said.join(", ");
  }
  // The answer's name as the approval page's button says it (inbox.js), so both sides use one wording.
  const ANSWER = { ONCE: "Only this once", BOOK: "Approve this conversation", ALWAYS: "Always for this person",
    PROPOSE: "Offer free times", IGNORE: "Decline", NEVER: "Never this sender" };
  // The trace's short reasons that read like code, in plain words.
  const PLAIN = { "owner must act": "it asks for something only you can do", "sender not on allowlist": "you have not approved this sender before",
    "proposed alternatives": "offered other times that are free" };
  const groupOf = (r) => GROUPS.find((g) => g.kinds.includes(r.kind));
  function evidence(r) {
    const ul = el("ul", "facts");
    for (const x of r.rule) ul.append(el("li", r.kind === "stopped" ? "bad" : "", "Rule: " + (PLAIN[x] || x)));
    for (const x of r.hard) if (!r.rule.includes(x)) ul.append(el("li", "bad", "Signal: " + x));
    for (const x of r.soft) ul.append(el("li", "", "Signal: " + x));
    const f = r.facts || {};
    if (f.sender_history) ul.append(el("li", "", "Sender: " + f.sender_history + (f.domain ? ", domain " + f.domain : "")));
    if (f.auth) ul.append(el("li", "", "SPF / DKIM / DMARC: " + [f.auth.spf, f.auth.dkim, f.auth.dmarc].join(" / ")));
    if (f.reply_to_elsewhere) ul.append(el("li", "bad", "Replies go to a different domain"));
    if ((f.asks_for || []).length) ul.append(el("li", "bad", "Asks for: " + f.asks_for.join(", ")));
    const steps = el("li", "sub", "What Steward did: " + did(r));
    steps.title = "Steps in the trace: " + (r.tools.join(", ") || "none") + " · email " + r.id;
    ul.append(steps);
    return ul;
  }
  function row(r, answer) {
    const d = el("details", "row");
    d.id = "mail-" + r.id.replace(/[^\w-]/g, "-");
    const state = answer ? "You answered: " + (ANSWER[answer] || answer) : KIND[r.kind];
    d.append(el("summary", "", el("div", "", el("span", "subj", r.subject), el("span", "sub", who(r) + " · " + state))));
    if (r.why_asked) d.append(el("p", "why-asked", "Why it asked: " + r.why_asked));
    d.append(evidence(r));
    return d;
  }
  function flash(e) { e.classList.remove("flash"); void e.offsetWidth; e.classList.add("flash"); }
  function jumpToCard(ev) {
    const tab = document.getElementById("tab-pending");
    if (tab && !tab.classList.contains("on")) tab.click();
    const card = document.querySelector("#pending article");
    const app = document.getElementById("try");
    if (!card || !app) return;
    ev.preventDefault();
    const wide = window.matchMedia("(min-width: 980px)").matches;
    const top = app.querySelector(".app-top");
    if (wide) app.scrollTo({ top: card.offsetTop - (top ? top.offsetHeight : 0) - 12, behavior: "smooth" });
    else app.scrollIntoView({ behavior: "smooth", block: "start" });
    flash(card);
  }
  function openGroup(key) {
    const g = document.getElementById("group-" + key);
    if (!g) return;
    g.open = true;
    g.scrollIntoView({ behavior: "smooth", block: "center" });
    flash(g);
  }
  let run = null;  // data.json's `away` section, kept so an answer on the approval page can redraw it
  function render(a) {
    const root = document.getElementById("away"), more = document.getElementById("away-more");
    if (a) run = a;
    a = run;
    if (!root || !a) return;
    const c = a.count, s = a.seconds_each;
    const n = { handled: a.handled, asked: a.asked, stopped: a.stopped, left: a.left };
    const formula = `${c.replied} replied or booked × ${s.replied} s + ${c.filed} filed × ${s.filed} s + ` +
      `${c.stopped} scams stopped × ${s.stopped} s + ${c.left} left for you × ${s.left} s = ${a.seconds_saved} s ≈ ${a.minutes_saved} min`;
    // What the visitor answered so far, by email; the emails that asked and still wait.
    const answers = (window.stewardDemo && window.stewardDemo.answered()) || {};
    const asked = a.rows.filter((r) => r.kind === "asked"), open = asked.filter((r) => !answers[r.id]);
    const done = asked.length > 0 && !open.length;
    const words = (g) => (g.done && done ? g.done : g);

    // Four numbers that add up to the emails; each one opens its emails in the list below.
    const legend = el("ul", "legend");
    for (const g of GROUPS) {
      const w = words(g);
      const b = el("button", "", el("span", "ic", icon(w.icon)), el("span", "", el("b", "", String(n[g.key])), el("span", "", w.label)));
      b.type = "button";
      b.setAttribute("aria-label", `${n[g.key]} ${w.label}: show these emails`);
      b.addEventListener("click", () => openGroup(g.key));
      legend.append(el("li", "k-" + g.key + (w !== g ? " done" : ""), b));
    }

    // Each email that asked: one line. While it waits, it points at the approval page where it is answered;
    // once answered, it says which answer was given.
    const lines = asked.map((r) => {
      const name = el("strong", "", r.from_name || r.domain);
      if (answers[r.id]) {
        return el("p", "needs answered", el("span", "ic", icon("check")),
          el("span", "", name, ` asked “${r.subject}”. You answered: `, el("strong", "", ANSWER[answers[r.id]] || answers[r.id]), "."));
      }
      const go = el("a", "go", "Answer it", icon("arrow"));
      go.href = "#try";
      go.addEventListener("click", jumpToCard);
      return el("p", "needs", el("span", "ic", icon("bell")), el("span", "", name, ` asks “${r.subject}” and waits for your yes.`), go);
    });
    const left = open.length;
    const headline = !asked.length ? `${a.emails} emails came in. None needs you.`
      : done ? `${a.emails} emails came in. You answered the ${asked.length} that needed you.`
        : `${a.emails} emails came in. ${left} ${left < asked.length ? "still " : ""}${left === 1 ? "needs" : "need"} you.`;

    // Redrawing keeps what the visitor had opened.
    const wasOpen = new Set([...document.querySelectorAll("#away details[open], #away-more details[open]")].map((d) => d.id || d.className));
    const keep = (d) => { if (wasOpen.has(d.id || d.className)) d.open = true; return d; };

    const hero = el("section", "hero",
      el("p", "eyebrow", "While you were away"),
      el("h2", "", headline),
      legend, ...lines,
      el("div", "saved", icon("clock"), el("span", "", "Time saved ", el("strong", "", `≈ ${a.minutes_saved} min`)), el("span", "pill", "estimate"),
        keep(el("details", "note", el("summary", "", "How this is estimated"),
          el("p", "", "A rough guess, not a measurement: a fixed number of seconds a person would spend on each kind of email, " +
            "times how many of each kind came in. A question to you counts 0 s. An email left for you only saves the " +
            "sorting, so it counts 15 s."),
          el("p", "", formula),
          el("p", "", `Counts from ${a.trace} (run ${a.run_id}), the same 15 emails and command the README and the video use.`)))));
    root.replaceChildren(hero);

    if (more) {
      const groups = GROUPS.map((g) => {
        const rows = a.rows.filter((r) => g.kinds.includes(r.kind));
        const d = el("details", "group k-" + g.key, el("summary", "", el("span", "dot"), words(g).list, el("span", "count", String(rows.length))),
          ...rows.map((r) => keep(row(r, answers[r.id]))));
        d.id = "group-" + g.key;
        return keep(d);
      });
      more.replaceChildren(el("h2", "", `Every email in the run (${a.emails})`), ...groups);
    }
  }
  window.stewardAway = render;
  document.addEventListener("steward-demo-answered", () => render());
  document.addEventListener("DOMContentLoaded", () => {
    const state = (window.stewardDemo && window.stewardDemo.ready) || Promise.resolve();  // the stored answers, if any
    Promise.all([fetch("data.json", { cache: "no-store" }).then((r) => r.json()), state]).then(([d]) => render(d.away)).catch(() => {});
  });
})();
