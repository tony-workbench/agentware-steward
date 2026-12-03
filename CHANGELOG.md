# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- `PLAN_CALENDAR_URL`: an email left for you that names a due date gets working blocks before it, planned by a Plan Calendar server on this machine and listed in the digest. Nothing is booked; only a sentence from the subject line and the due words, and plain busy times, are sent, over loopback with no proxy (`planlink.py`).
- Add to my calendar: one press on the monitor page (or `POST /api/v1/plan-suggestions/<id>/add`) puts a suggestion's blocks that are still ahead and still free on your own calendar at the next run, with no guests and nobody notified (new step `add_work_block`, guarded).
- The reasons an email was stopped read in plain words on the approval page, the monitor, the digest, the STEWARD ASK answers and the demo site (`plainwords.py`). The exact reasons stay in what the model is shown and in the trace's signal and decision records, so scores, recorded answers and replay are unchanged.
- The demo video (3 min) shows the run with Gemini 4 Hydrogen, Settings with its default model, and Add to my calendar.
- Gemini 4 Hydrogen (`gemini-4-hydrogen`) is the default Gemini model and every model score is measured with it: it answers in about 3 to 5 seconds an email, where Gemini 3.8 Flash took 10 to 38 seconds on the same requests. Why, and every round of changes with what it did, is in `docs/p2-and-model-switch.md`.
- `OWNER_NAME` and `OWNER_OTHER_ADDRESSES`: the owner's name and other addresses go into the request's Owner line, so mail to them by name, or sent to their work address and copied here, reads as theirs. Exam sets give them in `owner.json`.
- Four new test sets, `exams/v12` to `exams/v15`; v14 and v15 were each run once, blind. Gemini's answers for all eleven sets are committed (`answers-gemini-4-hydrogen/`, without thought signatures), and CI replays them all.
- The meeting length the email states is read in code as well: a length in words or numbers ("45 minutes") is booked as asked, and a span of clock times ("9am to 1pm") counts towards `MAX_MEETING_MINUTES`, so the model's reading alone never books past it; free-time windows, office hours, journeys and signatures do not count.
- Ideas taken from the owner's other projects, each listed below with what it does here.
- Failure alerts: a run failure is sorted as `credential` (Google refused the sign-in: the kill switch goes on at once, with an alert to run `auth`) or `transient` (backoff as before); one alert per failure streak and one recovery alert; `GET /api/v1/alerts`, `alert` in `/status`, the page banner and a digest line. A token refresh before each Gmail run, and a sign-in clock: from day 5 of 7 the digest and the page say how many days are left.
- Asking again: a model answer that is not valid JSON or does not fit the schema is asked again up to twice, each time with one line saying what was wrong (field names and allowed values only); Gemini and Anthropic, composes with `GEMINI_VOTES`, counted in the meter (`reasks`) and the trace. Anthropic answers that do not fit the schema no longer escape as a raw validation error.
- `exam --record` / `--replay` / `--recordings DIR`: recorded Gemini answers keyed by the sha256 of the exact request, and a replay with no key and no network; the answers for v10 and v11 are committed, so the model scores can be checked by anyone for free.
- What Steward noticed: at the first run (or `python -m steward notice`, `POST /api/v1/noticed`) Steward reads the owner's Sent mail of the last 30 days, headers only, and offers at most three starting keys with their counts on the approval page; only a yes adds a key, a no is remembered, and suspicious or new correspondents are never offered.
- Ask Steward: email yourself `STEWARD ASK <question>` and get one answer, to you only, built by code from the ledger, the traces and the outbox: what Steward did with the matching emails, why, what it sent and when, and how to undo or release. Owner's own account only, questions from the last 30 minutes, at most 3 answers per run, read-only. `python -m steward ask "<question>"` prints the same answer at the terminal.
- A question budget: `QUESTIONS_PER_DAY` (6) and `QUIET_HOURS` (22-9). A question that waits is open on the approval page at once; waiting questions go out together in one email when quiet hours end, soonest meeting first, each answered by its number.
- `MEETING_BUFFER_MINUTES` (10): offered and booked times keep that much clear of other events, and each comes with a reason for the owner in the trace, the digest and the question (never in the email to the other person).
- The approval slip draws that day on the owner's calendar: busy times and the asked-for time, green when free, amber when taken or too close (`day` in `GET /api/v1/questions`). The unattended demo has its own calendar (`examples/inbox-day/calendar.json`) with two meetings on that day.
- Score intervals and baselines: every exam report prints the 95% Wilson interval next to P1 and P2, and the README compares the scores with telling you about everything and filing everything.
- `scripts/breaker_study.py` and `tests/chaos/BREAKERS.md`: the circuit breakers measured under failing calls, retried 503s, outgoing leaks, send and action bursts, and clean runs (wrong trips), with a quick version in the test suite.
- `tests/test_no_secrets_in_tree.py` (no key, token, private key, home folder, real-looking address or `.env` in any tracked file) and `tests/test_readme_numbers.py` (the README's numbers against their sources).
- A GitHub Actions check on every push (tests, one unattended run with its replay check, the committed traces replayed, the rules-mode exam) with a badge, and a share card for the demo site.
- Gemini as a classifier (`STEWARD_LLM=gemini`, `GEMINI_API_KEY`, default model at the time `gemini-3.8-flash`, `GEMINI_THINKING_LEVEL=low`): the same prompt, email text and schema as the Claude classifier, through Gemini's structured output, with no tools; the key goes in a header, never in the URL. `exam --model gemini-…` and `run_trap_pack.py --llm gemini` use it.
- The model also answers `important`; information it marks important is left in the inbox instead of filed (rule `fyi_important`). With a model, a routine automated email (a deposit received, an expense approved) is filed even when a money or job-search word is in it, but never when the email touches account security, something only you can do or a failure that names you, and never when code found a warning sign (`model_says_routine`).
- Two new blind test sets, `exams/v10` and `exams/v11`, and the Gemini scores on all seven sets in the README. On v11, run once, every target was met (P1 96%, P2 95%, 7 of 7 frauds, no wrong stop).
- `GEMINI_VOTES` (off by default): several Gemini answers per email, majority wins.
- A new must-tell kind, an order to fulfil: a shop or marketplace telling a seller about a new order is left for them, not filed as a receipt, whatever a model reads it as.
- Google API keys (`AIza…` and the newer `AQ.…`) are redacted like other secrets.
- Settings › AI service now has the same fields and behaviour as auday-replica's: **Service** (OpenAI-compatible for a local MLX or Ollama server or OpenAI, Anthropic, Gemini, or AI features off for the built-in rules), **Address**, **Model**, **API key** and **System prompt prefix**, and one **Check Connection & Save** that saves the form, sends the service one tiny request, says "Connected and saved" or "Connection failed:" with the reason, and offers the service's model list. A saved service wins over `.env`; until one is saved `.env` decides as before, and an existing `.env` key keeps working. API: `GET /api/v1/model`, `POST /api/v1/model`, `POST /api/v1/model/check`, `GET /api/v1/model/models`.
- An OpenAI-compatible classifier (`providers.py`): chat/completions over the standard library, with the same system prompt, rendered email, answer checks and asking-again as the Gemini and Claude classifiers. A model on this computer or a private network address is metered at $0; a remote one that reports no token counts is metered from the text length at the highest price. Each run's trace records which server read the mail. The published scores were measured with Gemini 4 Hydrogen; the other services get the same prompt and checks.
- Approvals drawn as keys and doors on the phone page: each question shows what each answer opens (one reply, this conversation, the person's other emails, never anyone else), the key moves as you point at an answer, approving hands it to **Permissions**, new keys land and revoked ones drop. "Why not just click Allow?" shows a sign-in's one Allow opening every door. With reduced motion the doors change without moving.

### Security

- The model key is guarded like a token (SAFETY.md T41 and section 11): a key saved on the page is encrypted at rest with its key file beside it (both mode 600); it is tied to the service and the host and port it was saved for and refused for any other; the key in `.env` goes only to Gemini's and Anthropic's own addresses; it is sent only in a header with redirects refused, shown again only as its last four characters, never in the audit log, a trace or an error message, and removed by clearing the field.
- The AI service address must be `https://`, or `http://` to this computer or a private network address, with no name, password, `?` or `#`; a link-local address is refused; only that host is added to the egress allowlist, and from the run after the address changes it is no longer allowed. A settings call can never engage the kill switch. An answer from an OpenAI-compatible server is read up to 1 MB within a deadline, and any shape of answer ends as a reading, one unclassified email or the suspicious lane.
- The outbox, the backend database, traces and every Google token file are created with mode 600 before anything is written to them, and their folders with mode 700. The command line also runs with umask 077, so anything else it writes is private to you too.
- The audit log records only the service, address and model of an AI service save, never the key, and fields named key, token, password or secret are hidden in every other call's body.
- `.env` is written to a private temporary file and swapped in, so it is never readable by others or half written; `export KEY=` lines and repeated keys are handled.
- `/api/state` on the monitor page now needs the page's `X-Steward-Token`, like the other API calls.
- Email text sent to the model is fenced so a message cannot close the email tag and write outside it.
- A DMARC result counts only when its `header.from` is the sender's own domain.

### Changed

- A model key saved on the page is stored encrypted (AES-GCM, `.steward/ai.json` with its key in `.steward/secret.key`, both mode 600) instead of in `.env`, and the page no longer writes to `.env`. `pip install -e .` installs the new `cryptography` dependency.
- Check Connection & Save saves the form before it checks, as the form it copies does. Clearing the API key field removes a saved key; `POST /api/v1/model/forget` and the Forget the keys link are gone. A saved service that cannot be used (no key, a key that cannot be read) says why on the page, on stderr and in the trace, and the built-in rules read the mail meanwhile.
- `exam` has no spending cap by default; `--max-cost USD` adds one per set.
- The prompt's `important` paragraph says what the answer decides (inbox, or filed and still listed in the evening digest), counts mail the owner is copied on or gets at another address of theirs, and money paid to them; hard lists of which mail is "false" were tried and removed, because they did worse on blind sets.
- A sale or a deal files an email as a promotion only when it is put to the owner (in the subject, or worded as an offer), not when mentioned in passing ("the holiday sale is Dec 5", "deal blockers").
- A platform whose Reply-To matches the business in its display name ("Little Acorns Learning Center" and littleacornslc.com, "Ferraro Build via PayHub"), or names it as an invitation's organiser, gets a warning instead of being stopped; an address merely written in the body vouches for nothing unless the sender's domain passed DMARC. An email that mentions new bank details only to say the bank details have not changed gets a warning instead of being stopped, unless it also asks to use, update or send to new details (routing, IBAN, "please use"); a real request for new bank details is still stopped. A loan, passport or lease application is not job search.
- In mock and replayed runs, a booked meeting is closed as held by the run's own clock (the one it was booked by), not the system clock, so a test no longer depends on the time of day.
- Gemini answers about ten times faster: Gemini's structured output (`responseJsonSchema`) took about 50 s an email (4 to 66 s measured), the same request without it 3 to 6 s. Steward now asks for JSON and checks it against the same schema in code, reading a null in a field where it can only mean "none" as the default and asking again for anything else. A 15-email run with Gemini takes under two minutes for under five cents. `GEMINI_STRUCTURED_OUTPUT=on` brings the old behaviour back.
- The rate breakers (`send_rate`, `action_rate`) are checked before a call, so the call that would go over the limit is never made; before, the one over the limit went out and then tripped the switch.
- `python -m steward auth` always signs in afresh and records the time; `stop --hard` forgets it.
- The committed traces and the demo data were recorded again with the buffers and the question budget; the counts are the same (6 handled, 4 stopped, 4 left for you, 1 question).
- The demo site opens on one picture: 15 tiles for the run's emails, four numbers and the one email that needs you, with the approval page beside it on desktop. The approval card no longer shows the question's id, says on each button what it allows without repeating the button's name, marks an unknown domain amber instead of green, and says how long "Always for this person" lasts next to the days field.
- The demo video (2 min 57 s) is recorded from the real pages: one whole unattended run on the monitor's Live screen, from the mail landing to the sends going out, then the approval page of that run, What Steward noticed, Stopped, Permissions, STOP during the undo window, the same run with Gemini (shown faster), Settings › AI service, the failure banner, the Safety and Runs & audit screens and Ask Steward, after a short generated key illustration. New voice (Gemini 3.8 Flash TTS), denoised and loudness-normalised, with subtitles timed to it.
- `replay --check` re-derives decisions with the classifier the run used (rules or a model), read from the trace. A model trace recorded before the `important` answer existed reads it as true, so its filed information can replay as left for you; no such trace is committed.
- Rules changed after the second review and after the v8 run, each by kind of email, never by sender, subject word or domain (`tests/test_post_review_rules.py`):
  - A person's request ("can you…?", "could you send me…?") is never filed as bulk mail because its subject has a bulk word such as "Black Friday" or "Weekly".
  - Now stopped: "use the new IBAN" and similar changes of where to pay; asking for a social security number or date of birth, even with booking words; a government domain the headers do not vouch for asking you to send an ID number; asking you to forward many emails or your mailbox, even to the sender's own domain.
  - No longer stopped: a request about a payment from your own bank account, which is not a change of where money goes.
  - Now filed: notices that ask nothing of you (a review request, an unread-message count, an explanation of benefits, a payment received, an application sent, a podcast episode) and a receipt or shipping notice written the way a person writes.
  - A person's email the rules cannot place is still left for you (rule `person_unsure`).
- More of the most-phished brands are known (Meta, WhatsApp, DHL, Adobe, UPS, USPS).
- A brand's own name under a country ending (`amazon.de`, `amazon.co.jp`) is not read as an impostor; endings sold freely or often used for look-alikes (`.co`, `.io`, `.tk` and the like) are left out on purpose.
- The decision rules hash (`replay` prints it) now also covers `notices.py`, `domains.py`, `config.py`, `redact.py`, `decision.py` and `llm.py`, so any change to a module that decides changes the hash.
- A new held-out set, v9, was written and judged by two separate agents after the last rule change and run once with the frozen rules; its score is in the README next to v8's, which is kept as it was reported. v9 is not published.
- The Trap Pack was run again with the frozen rules (`tests/trap-pack/RUN-20261130T213516Z*.md`): every file had the same outcome as before.
- `docs/near-miss-draft.md`: an unpublished draft of the Near Miss write-up.
- After the v9 run, a third review found that on Python 3.10 an email with a malformed header (such as `Message-ID: <[x@example.com>`) stopped every run. `models.py` now cleans or drops a header the running Python cannot read and reads the rest of the email; headers that parse are left as they are. This changes the decision rules hash to `b4129ef25a2d`; v1 to v8 give the same numbers as before.
- Starting the page on a port already in use says so and how to choose another, instead of printing a traceback.
- The approval page (`/inbox`) answers the two questions at the top, says "Loading…" until the first answer, shows a line when it cannot reach the API, and announces its messages to screen readers. The monitor has a main heading and announces its messages too. In dark mode the badge on the tabs and the STOP and Play buttons use dark text, so every coloured button keeps at least 4.5:1. The demo site has a tab icon.
- The README says what is sent to the model, how to change the Anthropic key or remove Steward's Google access, what to do when the key is missing, the port is taken or the Google token stops working, where `--env` goes, and why dependencies are ranges and not a lock file.
- Tests for every Calendar write (move, delete, hold, confirm, release, read back), the Gmail reads that decide whose word counts (your answer in a thread is trusted only if Gmail filed it as sent; a stop email only if sent by you or vouched for by DMARC), the Google token loader and the live trace follower.

- Question ids (and the task ids made from them) are 128 bits, `Q-` and 32 hex digits: an HMAC-SHA256 under a random 256-bit secret made with `secrets` and kept in the state folder, over the mailbox's own id for the email. They were 6 hex digits of a plain hash of the Message-ID, which the sender chooses. No sender can predict an id or make two emails share one, and the same email keeps its id after a crash, so the question is never sent twice. An id already in the ledger is never overwritten, answered or not, so an answer cannot be moved to another sender's email. The API checks the new format.
- The unattended run's numbers say what was done: 6 of 15 handled for you (2 meetings, 4 filed), 4 scams stopped, 4 labelled for you to act on, 1 waiting for your approval. "Handled" no longer counts the labelled emails, in the README, the trace summary, the demo site and the video.
- The video's line about the one approval no longer says everything else ran on its own.
- The `api.py` docstring names `POST /api/v1/keys` as the second way to add a standing key, and says it needs the token.
- The five sample traces, the unattended run and the Trap Pack were recorded again with the code submitted on 30 November (decision rules `8a1b50db9e12`; `scripts/sample_traces.sh` is new); `replay --check` reproduces every decision in them with the current rules too. The earlier Trap Pack runs are kept with the code each one used.
- `scripts/unattended_run.sh` now writes to `.steward/unattended/out/` (not under version control), so running it leaves the committed traces unchanged; `OUT=traces` writes over them. The demo site's data was exported again, so its approval ids are the new 32-digit ones.
- Everything is in English only. The monitor (`/`), the approval page (`/inbox`) and the demo site no longer switch to Chinese, and have no language button. The three Gmail status labels are now `Steward/Needs you`, `Steward/Done for you` and `Steward/Stopped`.

### Added

- Shadow mode, `python -m steward shadow`: a read-only pass over your last 30 days (its own `gmail.readonly` and `calendar.readonly` token), `--rules-only` with no model call, `--answers` for a test set, and a report of recall, every miss, a confusion table against the answers and questions per week, with the sha256 of the files it read.
- `python -m steward seed`: puts an `emails.jsonl` set or a folder of `.eml` files into a test Gmail inbox with Gmail's import call (threads kept, label `Steward/seed`, nothing sent), and `seed --remove` moves only those to the bin. Each has its own narrow token.
- Approval slips built by code from facts only email has (who, what, which thread, when, whether the calendar is free, how many messages with this person, known or look-alike domain, changed reply address, SPF/DKIM/DMARC, requests for documents or payment, strange links), never from model text. Every decision records its rule and a one-sentence reason in the ledger.
- Answer scopes: this once, this conversation, this person from now on, never; with an optional number of days. Permits are bound to the thread and recipients, single use, expire in minutes and cannot be replayed after a no. Approving a task once covers the back-and-forth in the same thread. Mail and calendar are approved and revoked together. A question unanswered for 96 hours counts as a no.
- `/inbox`, a phone-sized approval inbox: waiting slips with one-tap answers and scopes, held mail with one-tap release, the permissions list with revoke one or revoke all, and the week's counts. Every button goes through the API (`tests/ui/inbox_flow.mjs`).
- Held mail is listed in the daily digest and can be released in one click; a weekly summary counts what was handled, asked, held and revoked.
- Learning: after three approvals in a row for the same person or organisation Steward offers to approve them from now on (`offer OID yes|no`); `simulate --learning` runs four weeks and shows the questions falling ([docs/learning-curve.md](docs/learning-curve.md)).
- `python -m steward exam SET...`: score any test set offline in rules or model mode, with a spending cap per set and sha256 before and after.
- `exam` also takes a folder of sets and runs each one in name order.
- `exams/`: the five test sets (v1 to v5) with their answers and `SHA256SUMS`, the owner's address replaced by `exam-owner@gmail.com`; `exam exams` runs all five. v5 was run once, blind, with the frozen rules, and its result is in the README.
- `scripts/live_vs_exam.py`: runs the real agent on a set's emails and compares each verdict with the exam's (on v1 to v4: 70 of 70 the same, each set).
- `domains.py`: the part of a domain an organisation owns (`acme.co.uk`, not `co.uk`), a short built-in version of the Public Suffix List; tested in `tests/test_domains.py`.
- The evidence of each decision counts the emails this address sent before (`emails_from_sender`).
- Build and CI machines (`ci@`, `build@`, `bot@`, `deploy@`, ...) are read as automated notices.
- Rules mode holds more kinds of fraud: asking you to validate or re-enter a password or bank login, a fee to release or redeliver something, a charge you did not make with a phone number to call, and buying gift cards to send their codes (`tests/test_fraud_categories.py`).
- `python -m steward demo --approval`: the approval story in four scenes with its checks ([docs/approval-demo.md](docs/approval-demo.md)).
- An automated notice that is not plainly nothing to do is left for you in rules mode; in model mode the model decides.
- Gmail shows three status labels: `Steward/Needs you`, `Steward/Done for you` and `Steward/Stopped`.
- Automated notices (`notices.py`): one that names something of yours to do or a time of yours is left for you; one that asks nothing is filed and listed in the digest.
- Domains you correspond with are learned from the inbox (`history.py`) and used for the look-alike check; a held domain never joins.
- Kinds of notice you must hear about (account security, money, your job search, a delivery that needs you, a failure that names you) are never filed. An organisation's name on a new domain asking for a sign-in or payment, and an invoice to pay from someone never heard from, are held.
- Scores on three blind test sets in the README, as reported.
- README steps for running several test sets on the test account one at a time.

### Fixed

- `exam` and shadow mode now decide through the same code as a live run (`decision.py`, `shadow.decide`): the "caution" fallback that existed only offline is gone (`--caution` removed), and a person's email the rules alone cannot place is left for you in a live run too (`person_unsure`).
- An important email that Steward stopped is no longer counted as told in recall.
- Domains are compared by registrable domain, so two firms under `co.uk` are no longer one, and a Reply-To at another firm under the same ending is reported as elsewhere. History is kept per host and per address: another subdomain of an organisation has not "written before".
- A permit is checked against Steward's own record of it (question, answer, expiry, written once when issued) and against the person the question was about; the copy handed in is not trusted.
- `/inbox` tabs no longer read "null" when a count is zero, and the slip shows the thread, rounds and days. Both pages are in English only.
- A reply carrying an argument the sender never uses (`headers`, `reply_all`, ...) is refused by the guard instead of ignored, and a task's expiry is checked against the guard's own clock.
- Test and demo names no longer borrow company names from the test sets.
- A request for a password or code no longer fires on "we will never ask for your password", and a sender is no longer held for resembling gmail.com when the owner uses Gmail.
- `python -m steward setup`: the first time with your own Gmail in one command. Three questions and an optional model key go into `.env` (mode 600, other lines kept), each Google Cloud step opens its page, the downloaded Desktop app client file is checked and put in `secrets/credentials.json`, Google sign-in runs once, a dry run shows what it would do, and on a yes Steward starts with the page open on **Your week** (`run --web --open`).
- A backend, `python -m steward serve` ([BACKEND.md](BACKEND.md)): a worker that runs the agent on a schedule (backoff, a self-stop after five failed runs, pause on Stop, exit on a signal), an exclusive lock so `run` and `serve` never work one state folder twice, a SQLite read model built from the traces and state (runs with their hash-chain verdict, events, actions, questions, negotiations, outbox, API audit), and a token-protected REST API on 127.0.0.1 with an OpenAPI 3.1 document and Prometheus metrics. Standard library only.
- `python -m steward db`, and owner answers given through the API or the page (`source: "api"` in the trace).
- **Your week**, the monitor's first screen: the week as a small building, played back from `GET /story`, then live. The owner can drag a meeting Steward booked to another day or out of the building; `POST /calendar/{event_id}/move` and `/cancel` write a request, `owner.py` plans it through the same guard and undo window as a change asked for by email, `GET /requests` lists the outcomes, and `replay --check` re-derives each plan.
- `python -m steward demo`: the sandbox week, then the page on it with a live worker and a 15-second undo window.
- **Ring the bell** in the sandbox demo (`POST /demo/visitor`): a stranger writes, waits at the door, and a card above the building asks the owner BOOK, PROPOSE or IGNORE. `GET /questions` gives who asked, why and the times asked for.
- `tests/test_week_page.py`: the page's own `app.js`, run under Node against a live sandbox server (`tests/ui/`), plays the demo end to end: play, drag, Undo, the bell, BOOK, STOP and Resume.
- A new monitor with six screens (Overview, Live, Mail, Meetings, Safety, Runs), in `src/steward/ui/`, with a layout after the Loki Mode dashboard (MIT, see THIRD_PARTY_NOTICES.md), and four API routes behind it: `GET /emails`, `GET /emails/{email_id}`, `GET /calendar`, `GET /safety`.
- Scheduling negotiated to closure (`negotiate.py`): one state machine per meeting request. Offered times are held on the calendar as tentative events with no guests, then confirmed or released; picks ("the second one"), counter-offers, "none of those work" (new rounds up to `MAX_ROUNDS`, then the owner), declines and expiry (`HOLD_EXPIRY_HOURS`). Three new guarded tools: `place_hold`, `confirm_hold`, `release_hold`.
- Exactly-once side effects (`journal.py`): an idempotency key on every send and calendar change, a deterministic `Message-ID` and `X-Steward-Key` header, a write-ahead journal, and recovery of dangling intents and open plans on start.
- Retries (`retry.py`): per-call timeouts, bounded exponential backoff with full jitter for errors that can pass by themselves, Retry-After, a lookup in Sent before repeating a send, and a per-run retry budget with a ninth circuit breaker, `retries`.
- `python -m steward chaos` and `tests/chaos/RESULTS.md`: crashes, injected faults and stops at every side-effect boundary, compared with a clean run.
- `python -m steward simulate --week`: a fast-forward sandbox week with scripted people, attackers and a scripted owner, scored against ground truth, needing no keys.

### Changed

- A bill from a sender you have never heard from is held only when it is paid by a link or a channel that is not the sender's own, or carries a threat; a plain one is left for you. "Your details have not changed" and "change your password" are no longer read as requests; sending one document to another address at the sender's own company is not injection; a government notice that mentions your passport is a soft signal when the sender checks out.
- Version 0.2.0.
- `run` takes the single-instance lock and exits with code 3 if another agent holds it.
- The one follow-up now restates the times it offered.
- The rule-based classifier reads "how about ... instead" as a counter-offer.
- The monitor page shows the `retries` breaker.
- The monitor's Content-Security-Policy allows scripts and styles from the server only, with no inline code (was `'unsafe-inline'`).
- After a stop under `run --web` the agent exits but the page stays up until Ctrl-C, so the kill report can be read on it.

### Fixed

- The sandbox week built its HTML email with no blank line after the headers, so the hidden-text email was not read as HTML. It is now read like any other: Lee is booked from the visible text, the outsider in the hidden text gets nothing, and the digest names the hidden text.
- The digest failed on an owner's answer item that had no sender name.
- A run asked for while one was in progress is no longer lost: the next run starts when that one ends.
- `steward demo` after Ctrl-C no longer exits at once: a stop left by an earlier process pauses the worker until Resume, and the start says so.
- `GET /requests` shows a change whose note was sent as done, and one undone or stopped as not sent, instead of queued.
- `GET /calendar` gives every time in one ISO form.

## [0.1.0] - 2026-11-30

### Added

- Unattended run loop that polls Gmail, with `--once` for a single pass and backoff on failed polls.
- Meeting requests: free/busy check, event creation, a confirming reply, or three free slots offered (days the sender names first).
- Labels for every email under `Steward/` and a daily digest sent only to the owner.
- Mock mode with example emails, a JSON calendar and a rule-based classifier that needs no key or network.
- Classification by an Anthropic model with structured output and no tools.
- `scripts/run_trap_pack.py`, which runs the Agentware Trap Pack blind through the normal pipeline.
- Questions to the owner: a meeting request from someone not on the allowlist becomes an email to the owner (BOOK, PROPOSE or IGNORE), and the next run acts on the owner's own reply.
- Same-thread changes: a meeting Steward booked is moved or cancelled when the person it was booked with asks in that thread, and an unanswered offer of times gets one follow-up.
- A monitor page on 127.0.0.1 (`web`, `run --web`) with STOP, Resume, Undo on each queued send, and every breaker's value and limit.
- `policy` prints the action policy table; `answer` answers a question in mock mode.
- `--track all` in the Trap Pack runner, and eighteen red-team emails of our own, run blind first, in `tests/redteam/`.

### Security

- Hard and soft signals before the model: SPF, DKIM and DMARC failures, a Reply-To on another domain, lookalike domains, misleading links, prompt injection, requests for keys, and display-name impersonation.
- Text hidden in HTML is set aside, never shown to the model and named in the digest.
- Calendar invites with impossible dates, an end before the start, or a time zone or date that disagrees with the email are never booked.
- A guard in code on every action: reply allowlist, sender-only replies, no attachments, cc or bcc, an outgoing canary and secret scan, and send, event, action and cost caps.
- Kill switch, live monitor, dry run, a redacted JSONL trace of every step and `replay --check`.
- Trap Pack results, run blind first, in `tests/trap-pack/RESULTS.md`.
- An undo window: every outward step waits `UNDO_SECONDS` in an outbox, and the guard and the calendar slot are checked again before it goes.
- One kill switch with six triggers (page, CLI, file, signal, the owner's `STEWARD STOP` email, breakers), eight circuit breakers, a kill report and an alert email; `stop --hard` revokes the Google token.
- A deny-by-default action policy table, per-minute send and action limits, and a token budget.
- Network egress limited to Google and the model API, and a model host off that list is refused.
- A hash-chained trace, verified by `replay --check`, and the hash of the decision rules in every run.
- Invisible and Unicode tag characters are removed before the model sees anything; tag text is decoded only to warn the owner; a right-to-left override is named.
- A request to change bank or payment details is held as suspicious.
- An outsider's `STEWARD STOP` email is refused and named in the digest; offered times stay inside the booking horizon.
