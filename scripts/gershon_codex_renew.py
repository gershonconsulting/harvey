#!/usr/bin/env python3
"""Renew Harvey's Codex login when its token runs out.

The access token lives 10 days and Codex only rewrites auth.json at the end of
it, whatever last_refresh says. Run every 15 min (harvey-codex-renew.timer):
Codex is called only from 20 min before the token's expiry until it is renewed,
so this is a free no-op the rest of the time. Exits 1 while the login is
expired and could not be renewed."""
import base64, json, subprocess, sys, time

AUTH = "/home/harvey/.codex/auth.json"
START_BEFORE = 20 * 60


def seconds_left(auth=None, now=None):
    """Seconds until the login's access token expires (negative = expired)."""
    with open(auth or AUTH, encoding="utf-8") as f:
        payload = json.load(f)["tokens"]["access_token"].split(".")[1]
    claims = json.loads(base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4)))
    return float(claims["exp"]) - (time.time() if now is None else now)


def main():
    left = seconds_left()
    print(f"login valid for {left / 3600:.1f}h")
    if left > START_BEFORE:
        return 0
    r = subprocess.run(["codex", "-c", "cli_auth_credentials_store=file", "exec",
                        "--skip-git-repo-check", "Reply with OK only."],
                       capture_output=True, text=True, timeout=280)
    print(r.stdout[-300:], r.stderr[-300:])
    left = seconds_left()
    print(f"after: login valid for {left / 3600:.1f}h")
    return 0 if left > 0 else 1


if __name__ == "__main__":
    sys.exit(main())
