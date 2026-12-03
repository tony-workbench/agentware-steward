# Development

## Layout

```text
src/steward/      the agent, the server and the pages (ui/); every module is listed in AGENT.md, Files
demo/             the video and its narration
docs/             the demo site (docs/demo/), the approval demo's transcript, the learning curve, the score history
exams/            the eleven test sets with their answers and recorded Gemini answers (v1 to v5, v10 to v15), owner address a placeholder
examples/         five example emails and a calendar for mock mode; ask-owner/ for the question demo
scripts/          run_trap_pack.py; live_vs_exam.py (a live run against the exam, verdict by verdict)
tests/            pytest suite (tests/ui/: the demo played on the page's own script), Trap Pack, red-team and chaos results, breaker measurements, Trap Pack and red-team traces
traces/           recorded sample runs
AGENT.md          architecture, tools, permissions, models
SAFETY.md         guardrails, kill switch, monitoring, audit trail
BACKEND.md        the service: worker, database, REST API, the monitor's screens
THIRD_PARTY_NOTICES.md  the MIT licence of the dashboard the monitor's layout follows
```

## Contributing

Issues and pull requests are welcome. Please add a test for any change to the signals, the policy or the guard.

### Development setup

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -e ".[test]"
cp .env.example .env
```

### Running tests

```bash
python -m pytest -q
```

The suite needs no account, key or network. `tests/test_no_secrets_in_tree.py` scans every tracked file for keys, tokens, private keys, home folders and addresses outside the example domains; `tests/test_readme_numbers.py` checks the numbers in the README and these docs against the files they come from (the unattended trace, a rules-mode run on `exams/`, the breakers in the code). `PYTHONPATH=src python scripts/breaker_study.py` measures the circuit breakers (under a minute) and writes [tests/chaos/BREAKERS.md](../tests/chaos/BREAKERS.md). `tests/test_week_page.py` also runs the page's own script through the whole demo under Node (18 or later) and is skipped when Node is not installed. Changes are listed in [CHANGELOG.md](../CHANGELOG.md).
