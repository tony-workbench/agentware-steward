# Steward

[![check](https://github.com/tony-workbench/agentware-steward/actions/workflows/check.yml/badge.svg)](https://github.com/tony-workbench/agentware-steward/actions/workflows/check.yml)

Steward runs one Gmail inbox and its Google Calendar unattended: it books the meetings people ask for, asks you before it deals with anyone new, files the rest and stops scams. Every step that leaves the mailbox is checked in code and waits in an undo window first, and every approval is scoped to one person, one conversation and a time limit instead of one "Allow" for everything.

**[Demo site](https://tony-workbench.github.io/agentware-steward/demo/)** (simulated mail, nothing is sent) · **[Video (3 min)](demo/steward-demo.mp4)**

## What you need

- Python 3.11 or newer.
- Nothing else for mock mode: no account, no key, no network.
- Optional: a model key, `GEMINI_API_KEY` or `ANTHROPIC_API_KEY`. Without one Steward uses its built-in rules.
- For your own mailbox: a Gmail account (a test account is best) and a free Google Cloud project; see [Live](docs/running.md#live-your-own-gmail-and-calendar-about-15-minutes).

## Steps

1. Clone and install:

   ```bash
   git clone https://github.com/tony-workbench/agentware-steward steward && cd steward
   python3 -m venv .venv && source .venv/bin/activate
   pip install -e ".[test]"
   cp .env.example .env          # the defaults are mock mode
   ```

2. Run one unattended run on 15 sample emails, then its replay check (about 20 s):

   ```bash
   bash scripts/unattended_run.sh
   ```

   It writes the run's trace to `.steward/unattended/out/`: every email read, decision, tool call and result. The same run is committed as [`traces/unattended-run.jsonl`](traces/unattended-run.jsonl).

3. See the approval story in four scenes, with its checks (a few seconds):

   ```bash
   python -m steward demo --approval
   ```

4. Open the pages: `python -m steward serve --mock`, then the address it prints (the monitor) and the same address with `/inbox` (the approval page for a phone).

5. To use your own Gmail and Calendar: `python -m steward setup` (about 15 minutes; [details](docs/running.md#live-your-own-gmail-and-calendar-about-15-minutes)).

## Test

```bash
python -m pytest -q
```

The suite needs no account, key or network.

## More commands

| What | Command | Needs | Cost |
|---|---|---|---|
| A week in a minute, with a scorecard (about 30 s) | `python -m steward simulate --week` | nothing | $0 |
| The page on the sandbox week, with a live worker | `python -m steward demo` | nothing | $0 |
| The Gemini scores, replayed from the committed answers | `python -m steward exam exams --model gemini-4-hydrogen --replay` | nothing | $0 |
| Gemini reading the five example emails | `python -m steward run --once --mock --digest` with `GEMINI_API_KEY` in `.env` | a Gemini key | under one cent |
| The exam of all eleven sets with Gemini | `python -m steward exam exams --model gemini-4-hydrogen` | a Gemini key | about $4.70 metered |
| Your own Gmail and Calendar | `python -m steward setup` | a test Gmail account and a Google Cloud OAuth client (free) | $0 for Google |

Keys: none for the first three rows. A model key is optional: `GEMINI_API_KEY` (a free key from aistudio.google.com is enough to try it) or `ANTHROPIC_API_KEY` (any paid tier); see [A model key](docs/running.md#1-a-model-key-2-min-optional). Google needs an OAuth client file, not a key; [Live](docs/running.md#live-your-own-gmail-and-calendar-about-15-minutes) has the steps.

## Honest limits

- Steward does not catch every scam. On the two newest blind sets it stopped 7 of 7 and 8 of 8 frauds with Gemini 4 Hydrogen, and 5 of 7 and 7 of 8 with the built-in rules alone.
- The built-in rules (no key) are much weaker than a model. They exist so the pipeline can be checked for free.
- It reads one message at a time, and only times written in English.
- It books only on your primary calendar, in working hours. Replies are short fixed templates; it never forwards, deletes or sends attachments.
- The network limit is enforced inside the Python process, not by a firewall.

The full list is in [Scores and limits](docs/scores.md#honest-limits).

## Docs

- [How Steward works](docs/overview.md): why scoped approvals, the approval story, features, and what one run does.
- [Running Steward](docs/running.md): the sandbox week, mock mode, live setup, Plan Calendar, shadow mode, commands and configuration.
- [Scores and limits](docs/scores.md): blind test sets, the Trap Pack, red-team results and known limits.
- [Traces and the video](docs/traces.md): how to read a trace and replay it.
- [Development](docs/development.md): repository layout and contributing.
- [AGENT.md](AGENT.md) (architecture), [SAFETY.md](SAFETY.md) (guardrails and kill switch), [BACKEND.md](BACKEND.md) (the service and its API), [docs/demo/](docs/demo/README.md) (the demo site).

## Acknowledgments

The test emails in `tests/trap-pack/` were run from the "Agentware 2026 Trap Pack, Hackathon Raptors", licensed CC BY 4.0. Only Steward's traces of those runs are kept here.

The monitor's layout and colours follow the dashboard of the Loki Mode skill (MIT), found in the Claude Code Templates component catalog; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## License

Steward is licensed under the MIT license. See the [LICENSE](LICENSE) file for details.
