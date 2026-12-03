# Steward demo site

`index.html` is Steward's phone approval page (the `/inbox` page of `steward serve`) as a click-through
demo that runs entirely in the browser: the Waiting, Stopped, Permissions and This week tabs, and every button (approve or decline with a scope, release a stopped email, revoke one
permission, revoke all, Reset demo).

**All data here is simulated.** The mail was written for this demo (every address is on a reserved
`.example` domain); none of it comes from a real mailbox or from the organizers' Trap Pack. The page is
not connected to any mailbox or server, and nothing is sent.

## What the page shows

1. **While you were away**: the canonical unattended run, read from `traces/unattended-run.jsonl` (15 emails,
   6 handled for you, 4 scams stopped, 4 left for you to do, 1 waiting for your approval), with each email's rule and evidence
   from the trace. *Time saved* is an estimate, not a measurement: 120 s per reply or booking, 20 s per email
   filed, 60 s per scam stopped, 15 s per email labelled and left, 0 s for a question to you
   (2×120 + 4×20 + 4×60 + 4×15 = 620 s ≈ 10 min).
2. **Try the approval page**: the same run, interactive: Sam Lee's request waits for your answer, the 4 scams are under Stopped, and This week counts the same 15 emails.

## How it works

- `data.json` holds real `/api/v1` responses, captured by `scripts/export_demo_site.py` from the state the
  unattended run left in `.steward/unattended/` (no account, no key, no network). The script checks that this
  state belongs to the run in `traces/unattended-run.jsonl`, so the summary and the approval page are one run.
  For each answer the waiting question offers, a copy of that state had the answer pressed and the next run
  done, so the page shows what the answer really turns into (for example the permission ALWAYS adds).
  Addresses outside reserved example domains (a look-alike such as `examp1e.com`) are shown as their domain only.
- `inbox.js` and `inbox.css` are copied unchanged from `src/steward/ui/`. `demo.js` stands in for the
  server: it answers the page's `fetch("/api/v1/...")` calls from `data.json` and keeps the state in
  `localStorage` (or in memory where storage is blocked). Answers are applied at once, as if the next run
  had already happened. `away.js` draws the summary and follows that state: once you answer Sam's
  request it says which answer you gave, and Reset demo puts it back.

## Regenerate

From the repository root (under a minute):

```bash
OUT=traces bash scripts/unattended_run.sh          # the run, recorded again into traces/
PYTHONPATH=src python scripts/export_demo_site.py   # the page, from that same run
```

Add `--away-only` to re-read only the trace. This rewrites `data.json` and recopies `inbox.js` and `inbox.css`. Preview with
`python3 -m http.server -d docs` and open `http://localhost:8000/demo/`.

## The video, and recording a walk-through (3 minutes)

The submitted video is [`demo/steward-demo.mp4`](../../demo/steward-demo.mp4) (3 min, voice by Gemini 3.8 Flash TTS, denoised and loudness-normalised; narration in [`demo/narration.md`](../../demo/narration.md)). It opens with a five-second generated illustration of a master key opening every door (fal); every screen after that is a recording of the real pages in a headless browser. In order, it shows:

- **The unattended run.** A sandbox backend (`python -m steward serve --mock`, the built-in rules, no key) waits with an empty inbox; the fifteen emails of `examples/inbox-day` land and the worker's own schedule runs them, with nobody at the keyboard. The monitor's Live screen shows each email, tool call and cost, the replies waiting out the 15-second undo window and going out, and then the day's Overview.
- **The approval page**, after a sandbox run of the same fifteen emails: Sam's question with the quiet-hours note, the calendar strip and the doors, tapped as on a phone; then What Steward noticed, Stopped and Permissions.
- **STOP.** A second sandbox run stopped with STOP while its sends wait.
- **Gemini 4 Hydrogen** on the same fifteen emails (shown faster: 68 s, $0.073).
- **Add to my calendar**, pressed on an email that is due, in a sandbox run with Plan Calendar on the same machine (all three suggested blocks added, no guests).
- **The monitor's other screens:** Settings › AI service, the failure banner, Safety, and Runs & audit.
- **The real answer of `python -m steward ask`** on that run.

To record a live walk-through yourself instead (about three minutes; the times below are a suggested pace): mock mode on one laptop, no account and no key. Before recording, from a fresh clone with `pip install -e .` done, run `python -m steward demo --approval` once (a few seconds; it ends with `13 of 13 checks passed`), then `python -m steward serve --state .steward/approval-demo` and open the address it prints with `/inbox` at the end, on a phone or in a narrow browser window. Keep the terminal with the transcript beside it ([docs/approval-demo.md](../approval-demo.md) is the same text).

1. **The problem (20 s).** Say: "To let an agent run my Gmail, Google asks once: read, send and delete all my mail." On the phone page, open **Why not just click "Allow"?**: a sign-in's one Allow swings every door open (read, send, delete, calendar), and Steward's key for one request opens one. "It names nobody, no conversation, no time and no limit, and one Allow covers everything after it."
2. **Steward's approval slip (40 s).** Scroll to the slip under it: do what, with whom (sam@…), the time asked for, the conversation, your calendar at that time (already taken) and what it may never do; each answer's button says what it allows (one reply, or up to 3 rounds over 14 days). Say: "Every field comes from the email and the calendar, in code; nothing on it was written by the model." Point at **Approve this conversation** and **Decline**, then open **More options** and point at the rest, watching the doors above them: only this once opens one reply, this conversation opens the conversation, always for this person opens their other emails too, decline opens nothing, never this sender bars them, and "anyone else" never opens. Press **Approve this conversation**: the key flies to **Permissions**. On the phone page, open **Waiting**: the same slip with the evidence under it (first time writing, a domain you do not deal with, SPF/DKIM/DMARC).
3. **The fake recruiter (35 s).** Scene 2: a job offer from a domain you have never dealt with asks for a photo of your licence and your bank details, and its Reply-To goes to a free mail address. "It never reached me as a question." Read the three reasons, written in code. On the phone, open **Stopped**: it is there with the same reasons and a **Release** button; the daily summary in the transcript lists it too. "If it were real, one press puts it back in my inbox."
4. **Approve once, not asked again (40 s).** Scene 3: you pressed **Approve this conversation** once. Tuesday 11 was taken, so Steward offered Sam three free times in the same thread and held them on the calendar; Sam answered "The second one works for me" and it was booked. Point at the check: *you were asked once in all*. Say: "The back and forth stayed inside what I approved. A new recipient, a cc or a new thread would be outside it, and it would ask again."
5. **Revoke (35 s).** Scene 4: Sam wrote again in a new conversation and was asked about again; you pressed **Always for this person** for 30 days. On the phone, open **Permissions**: each line says in plain words what Steward may do for whom, until when, with its own Revoke, and **Revoke all** at the bottom. Scene 4 pressed Revoke all: Sam's next request was asked about again instead of booked. Open **This week**: handled for you, asked you, stopped, revoked or undone.
6. **Close (10 s).** "Gmail's sign-in is a master key. Steward is the approval layer on top that knows threads, senders and domains." Show `13 of 13 checks passed` at the end of the transcript.

The scenes are plain runs of the agent through the real API, so the page shows what the transcript says. The answers in the scenes (Approve this conversation, Always for this person for 30 days, Revoke all) were pressed by the demo script through the same `/api/v1` routes as the page buttons.
