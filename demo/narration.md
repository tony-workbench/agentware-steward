# Steward demo: narration

English narration generated with Gemini 3.8 Flash TTS (voice Charon), one clip per line; the voice track is high-passed, denoised and loudness-normalised (-16 LUFS), with English subtitles timed to each clip. Apart from the short generated key illustration, every screen is a recording of the real pages in a headless browser: a sandbox backend with the built-in rules (no key), run from an empty inbox to the result with nobody touching it, the approval page after a sandbox run of the same fifteen emails, a second sandbox run stopped mid-way, the same run with Gemini 4 Hydrogen, and the Add to my calendar press on a run with Plan Calendar. narration-lines.txt lists the words spoken.

## 0:00.0 · Steward (11.1 s)

On screen: The name and one line on what it does.

- This is Steward. It handles my Gmail and calendar by itself, and asks me only when it needs to.
- Everything you see is recorded from the real app.

## 0:11.1 · Why approvals: one Allow opens every door (8.7 s)

On screen: A short generated illustration (fal, Kling image-to-video from a drawn first frame): a red master key passes and all four locked doors swing open.

- Why ask for approval at all? When you sign in and click Allow, you hand over one key that opens every door.

## 0:19.8 · Steward's key opens one door (8.5 s)

On screen: (recorded, the approval page) "Why not just click Allow?": a sign-in's one Allow opens Read, Send, Delete and Calendar; Steward's key for one request opens only Send in this conversation.

- Steward gives out small keys instead. Each one works for one person, one conversation, and a set time.

## 0:28.3 · Runs alone · a real run, live (27.9 s)

On screen: (recorded, the monitor's Live screen) A sandbox backend (`python -m steward serve --mock`, built-in rules, no key) waits with an empty inbox; fifteen emails land and the worker's schedule picks them up with nobody at the keyboard: emails read, tool calls, guard blocks and cost live; two replies wait out the 15-second undo window and go; then Overview: 15 handled, 6 alone, 1 asked, 4 left for you, 4 held, 1 meeting booked, 2 replies sent.

- Late in the evening, fifteen emails arrive. No one is at the computer. Steward picks them up on schedule.
- The screen shows each step as it happens: emails read, actions taken, actions blocked, and cost.
- No reply goes out right away. Each one waits fifteen seconds, so I can undo it.
- The result: six handled, four scams stopped, four left for me, and one question.

## 0:56.2 · Asks only when it should · Sam's question (16.0 s)

On screen: (recorded, the approval page after a sandbox run of the same fifteen emails, on a phone) Sam's card: the quiet-hours note, Thursday on the owner's calendar with Sam's 11 AM free, and the doors: a tap on an answer shows what it opens, a second tap approves and the key goes to Permissions.

- Sam is new, so Steward asks me first. It's late, so the question waits until nine. I can still answer now.
- I can see Sam's time on my calendar. One tap shows what an answer allows. A second tap approves it.

## 1:12.2 · What Steward noticed (7.6 s)

On screen: (recorded) What Steward noticed: two starting keys from the owner's Sent mail of the last 30 days, each with its count, Yes and No, keep asking.

- Steward also sees who I email often and offers to trust them. Nothing changes until I say yes.

## 1:19.8 · Scams stopped (7.3 s)

On screen: (recorded) The Stopped tab: the run's four scams arrive, each with the reasons written in code and a Release button.

- Scams are stopped, not asked about. Each one shows why it was stopped.

## 1:27.0 · Revoke (6.5 s)

On screen: (recorded) Permissions: the key Sam's approval made, and Revoke all.

- All the keys I gave are on one page. I can take any of them back.

## 1:33.5 · STOP (11.1 s)

On screen: (recorded, a second sandbox run) Sends wait in the undo window; STOP is pressed: the kill switch engages and the queued sends move to Undone or cancelled.

- If something looks wrong, I press Stop. Replies still waiting are cancelled. Nothing goes out.
- Steward records what it stopped and how fast.

## 1:44.6 · The same run with Gemini 4 Hydrogen (12.3 s)

On screen: (recorded, shown faster) The same fifteen emails in a sandbox with Gemini 4 Hydrogen, the default model: the model cost rises email by email to $0.073; the run takes 68 seconds.

- With a Gemini key, the same run uses Gemini 4 Hydrogen to read each email. Fifteen emails in about a minute, for under ten cents. The code still decides what goes out.

## 1:56.9 · Time to work on what is due (11.0 s)

On screen: (recorded, the monitor's Mail screen) A sandbox run with Plan Calendar on the same machine: the email "Can you review the launch plan by Friday?" was left for the owner, and Plan Calendar suggested three working blocks before Friday. Add to my calendar is pressed; the next run checks each block again and adds all three to the owner's own calendar, with no guests: "Added to your calendar: 3 of 3."

- When an email has a deadline, Plan Calendar suggests time to work on it. One press puts that time on my calendar, only where I'm free, with no one invited.

## 2:07.9 · Settings › AI service (7.4 s)

On screen: (recorded) Settings › AI service: Service, Address, Model, API key and System prompt prefix, and Check Connection & Save.

- To use a model, I pick the service and paste a key. Steward checks it once and never shows it again.

## 2:15.2 · When it is stuck (7.4 s)

On screen: (recorded) The monitor's banner after a run failed: Steward will try again with longer waits.

- If Steward gets stuck, it says so on the page, and tells me again when it's fixed.

## 2:22.6 · The safety screen (7.7 s)

On screen: (recorded) The Safety screen: the kill switch, guard blocks by rule, the nine circuit breakers and what was held.

- The safety screen shows what was blocked and why, the automatic shut-offs, and every email that was stopped.

## 2:30.4 · Hash-chained, replayable runs (9.0 s)

On screen: (recorded) Runs & audit: the run with its hash chain verified against the run summary, and its timeline.

- Every run is saved as a record that shows if anything was changed. Replaying it gives the same decisions.

## 2:39.3 · Ask Steward by email (6.7 s)

On screen: The real answer to `STEWARD ASK what happened to the email from Sam?` on that run (`python -m steward ask`).

- I can also email Steward a question. The answer comes from its own records, not from a model.

## 2:46.1 · Measured, and anyone can check (6.5 s)

On screen: The breaker study (tests/chaos/BREAKERS.md), the Gemini scores replayed with no key, and the CI check.

- The safety limits are tested, and anyone can replay the Gemini scores without a key.

## 2:52.6 · Steward (6.9 s)

On screen: The demo address and the code address.

- Steward: small keys, not a master key. The code and the demo are public.
