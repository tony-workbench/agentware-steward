"""The "Your week" screen as the demo uses it, end to end: the page's own app.js (run under Node with
the small DOM in tests/ui/dom.mjs) against a live sandbox server with its worker, as `steward demo`
serves it. tests/ui/week_flow.mjs plays the week, drags meetings, presses Undo, rings the bell and
answers BOOK, and presses STOP with a letter in the air, and checks what the page sends and draws.

What it cannot see is layout and paint (that is checked by eye in a browser); it skips without Node."""

from __future__ import annotations

import shutil
import subprocess
import threading
from pathlib import Path

import pytest

from steward import simulate
from steward.service import Worker
from steward.store import Store
from steward.web import serve

ROOT = Path(__file__).resolve().parents[1]
NODE = shutil.which("node")


@pytest.mark.skipif(NODE is None, reason="needs Node to run the page's script")
def test_the_demo_works_on_the_page_itself(tmp_path, monkeypatch):
    monkeypatch.delenv("STEWARD_API_TOKEN", raising=False)
    base = tmp_path / "sim-week"
    simulate.run_week(base)
    s = simulate.demo_settings(base, undo_seconds=2)
    store = Store.for_settings(s)
    worker = Worker(s, store)
    thread = threading.Thread(target=worker.loop, kwargs={"tick": 0.05}, daemon=True)
    thread.start()
    server, url = serve(s, port=0, background=True, store=store, worker=worker)
    try:
        out = subprocess.run([NODE, str(ROOT / "tests/ui/week_flow.mjs"), str(ROOT / "src/steward/ui/app.js"),
                              url.rstrip("/")], capture_output=True, text=True, timeout=240)
    finally:
        worker.shutdown = True
        worker.poke()
        server.shutdown()
        server.server_close()
        thread.join(timeout=10)
    assert out.returncode == 0, out.stdout + out.stderr
    assert "all passed" in out.stdout
