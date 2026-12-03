"""Export the static demo site's data (docs/demo/data.json) from a real mock-mode run.

    PYTHONPATH=src python scripts/export_demo_site.py [--out docs/demo]

Run `OUT=traces bash scripts/unattended_run.sh` first. The whole page then shows that one run: the
summary at the top is read from its trace (traces/unattended-run.jsonl), and the approval page below is
what the real /api/v1 routes answer on the state that same run left in .steward/unattended/ (its run id
is checked against the trace). No account, no key, no network: mock mode, mail written for this demo.

Captured: the five GETs the page makes in that state, then for every waiting question and every answer
it offers, a copy of that state with the answer pressed and the next run done (what the answer turned
into: the grants it added, the new week numbers, and what pressing each new grant's Revoke gives).
Last, Release on each stopped email, then Revoke and Revoke all, on a copy, with their answers kept.
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import sys
import tempfile
import time
from datetime import timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from steward import clock  # noqa: E402
from steward.approvaldemo import Client  # noqa: E402
from steward.config import Settings  # noqa: E402
from steward.plainwords import plain_all  # noqa: E402

# The unattended run's folder (scripts/unattended_run.sh) and its mail: examples/inbox-day, written for
# this demo. Not the organizers' Trap Pack.
RUN = ROOT / ".steward" / "unattended"
INBOX = ROOT / "examples" / "inbox-day"
SOURCE = "written for this demo"  # every item below; none comes from the organizers' Trap Pack
GETS = {"questions": "/api/v1/questions?status=open", "offers": "/api/v1/offers?status=open",
        "held": "/api/v1/held", "grants": "/api/v1/grants", "summary": "/api/v1/summary?days=7"}
SHIPPED = ("inbox.js", "inbox.css")
TRACE = ROOT / "traces" / "unattended-run.jsonl"  # the canonical unattended run (README and video use its numbers)
# Time saved is an estimate, never measured: fixed seconds a person would spend on each kind of email.
SECONDS = {"replied": 120, "filed": 20, "stopped": 60, "left": 15, "asked": 0}
ADDRESS = re.compile(r"[\w.+-]+@([\w-]+(?:\.[\w-]+)+)")


def reserved(domain: str) -> bool:
    """Domains no one can own (RFC 2606): .example, .test, .invalid, and example.com/.org/.net."""
    d = domain.lower()
    return d.endswith((".example", ".test", ".invalid")) or any(d == b or d.endswith("." + b)
                                                                for b in ("example.com", "example.org", "example.net"))


def shown(text: str) -> str:
    """An address on a reserved domain stays; any other is shown as its domain only."""
    return ADDRESS.sub(lambda m: m.group(0) if reserved(m.group(1)) else f"(an address at {m.group(1)})", str(text))


def masked(value):
    """`shown` applied to every string in an API answer."""
    if isinstance(value, dict):
        return {k: masked(v) for k, v in value.items()}
    if isinstance(value, list):
        return [masked(v) for v in value]
    return shown(value) if isinstance(value, str) else value


def away(path: Path = TRACE) -> dict:
    """What the unattended run did with each email, read from its trace (same rules as scripts/trace_summary.py)."""
    events = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
    emails, plans, signals = {}, {}, {}
    for e in events:
        if e["type"] == "email_seen":
            emails[e["email"]["id"]] = e["email"]
        elif e["type"] == "decision" and e.get("plan"):
            plans[e["step"]] = e["plan"]
        elif e["type"] == "signals":
            signals[e["step"]] = e.get("signals") or {}

    def by_step(table: dict, mid: str):
        return next((v for k, v in table.items() if k.startswith("email:") and mid.startswith(k[6:])), None) or {}

    rows = []
    for mid, mail in emails.items():
        plan, sig = by_step(plans, mid), by_step(signals, mid)
        acts = [a["tool"] for a in plan.get("actions", [])]
        lane = plan.get("lane", "")
        if lane == "suspicious":
            kind = "stopped"
        elif "ask_owner" in acts:
            kind = "asked"
        elif lane == "action_needed":
            kind = "left"
        elif {"send_reply", "create_event"} & set(acts):
            kind = "replied"
        else:
            kind = "filed"
        why = ""
        for a in plan.get("actions", []):
            m = re.search(r"Why I am asking: (.+)", str((a.get("args") or {}).get("body", "")))
            if a["tool"] == "ask_owner" and m:
                why = m.group(1).strip()
        addr = mail.get("from_addr", "")
        domain = addr.split("@")[-1]
        rows.append({"id": mid, "kind": kind, "lane": lane, "from_name": mail.get("from_name", ""),
                     "from": addr if reserved(domain) else "", "domain": domain,
                     "subject": shown(mail.get("subject", "")),
                     # the reasons in plain words, as the owner reads them in the app (plainwords.py)
                     "rule": [shown(r) for r in plain_all(plan.get("reasons", []))],
                     "hard": [shown(r) for r in plain_all(sig.get("hard", []))],
                     "soft": [shown(r) for r in plain_all(sig.get("soft", []))],
                     "facts": sig.get("facts") or {}, "tools": acts, "why_asked": shown(why)})
    count = {k: sum(r["kind"] == k for r in rows) for k in SECONDS}
    saved = sum(SECONDS[k] * n for k, n in count.items())
    run = next(e for e in events if e["type"] == "run_start")
    return {"trace": "traces/unattended-run.jsonl", "run_id": run["run_id"], "emails": len(rows),
            "handled": count["replied"] + count["filed"], "left": count["left"], "asked": count["asked"],
            "stopped": count["stopped"],
            "count": count, "seconds_each": SECONDS, "seconds_saved": saved, "minutes_saved": round(saved / 60),
            "rows": rows}  # copied unchanged from src/steward/ui; demo.js answers their fetches


def run_id(trace: Path) -> str:
    for line in trace.read_text(encoding="utf-8").splitlines():
        if '"run_start"' in line:
            return json.loads(line)["run_id"]
    return ""


class Story:
    """A copy of the unattended run's folder, with an API server and a virtual clock on it."""

    def __init__(self, base: Path):
        from steward.web import serve

        shutil.copytree(RUN, base)
        shutil.copytree(INBOX, base / "inbox")
        newest = max(clock_of(p) for p in INBOX.glob("*.eml"))
        # A fixed clock 5 minutes after the newest email (the run itself used the wall clock): the dates on the
        # slips and the grants' end dates are worked out from it, so they read the same whenever this is exported.
        self.now = newest + timedelta(minutes=5)
        # The settings scripts/unattended_run.sh runs with, on the copy; the undo window is 0 for the next runs.
        self.s = Settings(mode="mock", llm="mock", owner_email="owner@example.com", allowlist=[], allow_owner_domain=True,
                          trace_dir=base / "traces", state_dir=base / "state", stop_file=base / "state" / "STOP",
                          mock_inbox_dir=base / "inbox", mock_calendar_file=base / "calendar.json", undo_seconds=0,
                          keys_file=base / "keys.md", timezone="America/Los_Angeles",
                          max_actions_per_minute=120, max_actions_per_run=150)
        clock.set_virtual(self.now)
        self.server, _ = serve(self.s, port=0, background=True)
        self.api = Client(self.server.server_address[1], (self.s.state_dir / "api_token").read_text().strip())

    def close(self) -> None:
        self.server.shutdown()
        self.server.server_close()
        clock.set_virtual(None)

    def tick(self, minutes: int) -> None:
        from steward.agent import run_once

        now = self.now + timedelta(minutes=minutes)
        clock.set_virtual(now)
        self.s.mock_now = now.isoformat()
        run_once(self.s, echo=None)
        time.sleep(1.1)  # the API refreshes its database at most once a second

    def get(self, path: str) -> dict:
        status, body = self.api("GET", path)
        if status != 200:
            raise SystemExit(f"GET {path} answered {status}: {body}")
        return body

    def snapshot(self) -> dict:
        return {name: self.get(path) for name, path in GETS.items()} | {"summary": self.summary()}

    def summary(self) -> dict:
        """The week's numbers. The trace stamps each email with the wall clock, not the virtual one, so the
        last 7 days are counted back from now (the clock is put back for the request, then set again)."""
        virtual = clock.now_utc()
        clock.set_virtual(None)
        try:
            return self.get(GETS["summary"])
        finally:
            clock.set_virtual(virtual)

    def open_qid(self, sender: str) -> str:
        return next((q["qid"] for q in self.get(GETS["questions"]).get("questions", []) if q.get("sender") == sender), "")


def clock_of(eml: Path):
    from email import message_from_bytes
    from email.utils import parsedate_to_datetime

    return parsedate_to_datetime(message_from_bytes(eml.read_bytes())["Date"])


def revoke_each(story: Story, grants: list[dict], minute: int) -> dict:
    """Press Revoke on each grant listed, run once, and keep the answer and the grant afterwards."""
    out = {}
    for g in grants:
        if not g.get("revoke"):
            continue
        status, body = story.api(g["revoke"]["method"], g["revoke"]["path"], g["revoke"].get("body"))
        story.tick(minute)
        minute += 5
        after = next((x for x in story.get(GETS["grants"])["grants"] if x["id"] == g["id"]), None)
        out[g["id"]] = {"status": status, "response": body, "grant_after": after}
    return out


def variant(tmp: Path, sender: str, option: str) -> dict:
    """Replay the story, press `option` on `sender`'s question, run once, and keep what changed."""
    story = Story(tmp / "approval-demo")
    try:
        before = story.get(GETS["grants"])["grants"]
        body = {"answer": option, **({"days": 30} if option == "ALWAYS" else {})}
        status, response = story.api("POST", f"/api/v1/questions/{story.open_qid(sender)}/answer", body)
        story.tick(10)
        after = story.snapshot()
        known = {g["id"]: g for g in before}
        added = [g for g in after["grants"]["grants"] if g["id"] not in known]
        changed = [g for g in after["grants"]["grants"] if g["id"] in known and g != known[g["id"]]]
        return {"request": body, "status": status, "response": response, "grants_added": added,
                "grants_changed": changed, "summary_after": after["summary"],
                "questions_after": [q["qid"] for q in after["questions"]["questions"]],
                "revoke": revoke_each(story, added, 20)}
    finally:
        story.close()
        shutil.rmtree(tmp / "approval-demo", ignore_errors=True)


def export_away(out: Path) -> None:
    """Refresh only the trace part of data.json (seconds, not minutes)."""
    data = json.loads((out / "data.json").read_text())
    data["away"] = away()
    text = json.dumps(data, indent=1, ensure_ascii=False, sort_keys=True)
    check(text)
    (out / "data.json").write_text(text + "\n")


def export(out: Path) -> dict:
    if not (RUN / "state").is_dir() or not run_id(TRACE) or \
            run_id(TRACE) not in {run_id(p) for p in (RUN / "traces").glob("run-*.jsonl")}:
        raise SystemExit("run `OUT=traces bash scripts/unattended_run.sh` first: the approval page must show the same "
                         "run as traces/unattended-run.jsonl")
    with tempfile.TemporaryDirectory(prefix="steward-demo-site-") as t:
        tmp = Path(t)
        story = Story(tmp / "approval-demo")
        try:
            state = story.snapshot()
            questions = state["questions"]["questions"]
            held = state["held"]["held"]
            if not questions or not held or not state["summary"].get("emails"):
                raise SystemExit("the run did not leave the state the demo needs (a question, a held email, numbers "
                                 "for the week); the week counts back 7 days from now, so run the unattended run again")
            actions: dict = {"release": {}, "revoke": {}, "revoke_all": None}
            for h in held:  # Release each stopped email, then Revoke one and Revoke all, on a copy
                status, body = story.api("POST", f"/api/v1/held/{h['email_id']}/release")
                actions["release"][h["email_id"]] = {"status": status, "response": body}
            story.tick(5)
            actions["held_after_release"] = story.get(GETS["held"])
            grants_on = [g for g in story.get(GETS["grants"])["grants"] if g.get("revoke")]
            actions["revoke"] = revoke_each(story, grants_on, 10)
            status, body = story.api("POST", "/api/v1/grants/revoke-all")
            actions["revoke_all"] = {"status": status, "response": body}
            story.tick(30)
            actions["grants_after_revoke_all"] = story.get(GETS["grants"])
            actions["summary_after_all"] = story.summary()
            virtual_now = story.now
        finally:
            story.close()
            shutil.rmtree(tmp / "approval-demo", ignore_errors=True)

        answers: dict = {}
        for q in questions:
            answers[q["qid"]] = {o: variant(tmp, q["sender"], o) for o in q.get("options", [])}

    data = {
        "about": "Simulated sample data for the Steward demo site. Produced by scripts/export_demo_site.py from a "
                 "real mock-mode run (no account, no key, no network): every body below is what the /api/v1 "
                 "routes answered. All mail was written for this demo; it is not from any real mailbox.",
        "virtual_now": virtual_now.isoformat(),
        "provenance": {"default": SOURCE, "trap_pack": []},  # ids of items from the organizers' Trap Pack: none
        "away": away(),
        "state": masked(state),
        "answers": masked(answers),
        "actions": masked(actions),
    }
    text = json.dumps(data, indent=1, ensure_ascii=False, sort_keys=True)
    check(text)
    out.mkdir(parents=True, exist_ok=True)
    (out / "data.json").write_text(text + "\n")
    for name in SHIPPED:
        shutil.copyfile(ROOT / "src/steward/ui" / name, out / name)
    return data


def check(text: str) -> None:
    """Refuse to write anything a public page must not carry."""
    bad = [a for a in set(re.findall(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+", text)) if not reserved(a.split("@")[1])]
    if bad:
        raise SystemExit(f"data.json would carry addresses outside reserved domains: {sorted(bad)}")
    for word in ("/home/", "/tmp/", "/Users/", "/var/folders/", "/private/", "api_token", "Bearer "):
        if word in text:
            raise SystemExit(f"data.json would carry {word!r}")


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("--out", type=Path, default=ROOT / "docs" / "demo")
    p.add_argument("--away-only", action="store_true", help="only re-read the trace into an existing data.json")
    args = p.parse_args()
    if args.away_only:
        export_away(args.out)
        print(f"Updated the trace summary in {args.out / 'data.json'}.")
        return 0
    t0 = time.time()
    data = export(args.out)
    n = sum(len(v) for v in data["answers"].values())
    print(f"Wrote {args.out / 'data.json'}: {len(data['state']['questions']['questions'])} questions, "
          f"{len(data['state']['held']['held'])} held, {len(data['state']['grants']['grants'])} grants, "
          f"{n} answers replayed, in {time.time() - t0:.0f} s.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
