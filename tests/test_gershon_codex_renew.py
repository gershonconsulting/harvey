"""The login keeper: calls Codex only near the token's real expiry, and the
alert stays quiet only for the short renewal window."""
import base64
import importlib.util
import json
import sys
import time
from pathlib import Path
from types import SimpleNamespace

import pytest

SCRIPTS = Path(__file__).resolve().parent.parent / "scripts"


def load(name):
    if str(SCRIPTS) not in sys.path:
        sys.path.insert(0, str(SCRIPTS))
    spec = importlib.util.spec_from_file_location(name, SCRIPTS / f"{name}.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def write(path, left):
    claims = base64.urlsafe_b64encode(json.dumps({"exp": time.time() + left}).encode()).decode().rstrip("=")
    path.write_text(json.dumps({"tokens": {"access_token": f"h.{claims}.s"}}))


@pytest.mark.parametrize("left,renewed,calls,code", [
    (2 * 86400, None, 0, 0),        # 8 days old, 2 left: nothing to do
    (600, None, 1, 0),              # near the end, not renewed yet, still valid
    (-60, 10 * 86400, 1, 0),        # expired, renewed
    (-60, None, 1, 1),              # expired, renewal failed
])
def test_codex_is_called_only_near_expiry(tmp_path, monkeypatch, left, renewed, calls, code):
    mod = load("gershon_codex_renew")
    auth = tmp_path / "auth.json"
    write(auth, left)
    monkeypatch.setattr(mod, "AUTH", str(auth))
    seen = []

    def run(*a, **k):
        seen.append(a)
        if renewed:
            write(auth, renewed)
        return SimpleNamespace(stdout="OK", stderr="")

    monkeypatch.setattr(mod.subprocess, "run", run)
    assert mod.main() == code
    assert len(seen) == calls


@pytest.mark.parametrize("left,quiet", [
    (2 * 86400, False), (60, True), (-600, True), (-3600, False)])
def test_alert_is_quiet_only_while_renewing(monkeypatch, left, quiet):
    mod = load("gershon_reports")
    monkeypatch.setattr(mod, "seconds_left", lambda: left)
    assert mod.login_auto_renewing() is quiet


def test_unreadable_login_is_never_quiet(monkeypatch):
    mod = load("gershon_reports")

    def boom():
        raise OSError("gone")

    monkeypatch.setattr(mod, "seconds_left", boom)
    assert mod.login_auto_renewing() is False
