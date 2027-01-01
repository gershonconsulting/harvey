# STATUS - harvey (Gershon cold-email agent)
- 2026-11-23: weekly report (scripts/gershon_weekly.py + deploy/harvey-weekly.{service,timer}, Mon 12:00 UTC) replaces harvey-daily + harvey-stats timers. Olivier: daily email made no sense.
Updated: 2026-12-15
- 2026-12-31: v0.3.5 Harvey no longer pauses 2 days in every 10: the ChatGPT/Codex login is judged by its real expiry (10 days), not a fixed 8-day age. The keeper renews it at expiry; an alert goes out only if that fails for 45 min.
- 2026-12-10: v0.3.4 internal report subjects (daily, alerts, drafts, new lead) follow the email subject standard.

## State
- ✅ 2027-01-01 (Olivier: Campaign's dashboard display is the norm for "All our platforms"): raised tiles, numbers that count up, dials next to percentages. Shared file ga-dash.js, copied unchanged from gershonconsulting/campaign docs/dashboard-standard. Display only, no figure changes. ❌ Not online: needs the server update (git pull, restart).
- Harvey is PAUSED on purpose and runs on a VPS (/opt/harvey). Nothing here is deployed by merge.
- main includes PR #7 (no double sign-off on old drafts) and PR #8 (alert "N waiting" at most once per UTC day,
  red cross only for real failures).
- Full test suite on merged main: 3021 passed, 26 skipped (local run, 2026-11-14).
- 2026-12-15: fixed the windows-latest CI failure (test_unusable_html_signature_holds_sending had a 100 KB test id,
  longer than Windows allows in PYTEST_CURRENT_TEST). Short ids now; this stops the "Run failed: tests" emails.
- 2026-11-15: branch nightly/2026-11-15-harvey-botcheck-guard (v0.3.1) - bot-check / error page titles
  ("Checking your browser", "404 Not Found") are never a company name. Scout wiring still to push.
- 2026-11-16: branch nightly/2026-11-16-harvey-daily-v2 (v0.3.2) - daily report v2 (one readable email,
  scripts/gershon_daily.py), rebased on main; replaces PR #10. Full suite 3072 passed, 26 skipped.

## Deploy route
- VPS only: git pull in /opt/harvey, restart the Harvey service and the report timers. Do not edit its .env here.

## Done
- [x] #7, #8 merged.
- [x] #9 merged 2026-11-15: review in Gmail Drafts (two-way sync timer, not deployed).
- [x] #4 merged 2026-11-15: Streak "GC Campaigns" sync (Origin H01) + reply alert counts real prospect replies only.
  Runs only once STREAK_API_KEY is in /opt/harvey/.env (not set; Olivier's OK). Try `gershon_streak.py dry-run` first.

## Open
- [ ] VPS pull + restart (not done; needs access to the VPS).
- [ ] Daily report v2 PR: merge, then VPS pull; check the "harvey-loop" unit exists; close #10.
- [ ] Discard the drafts already written for "Checking your browser" on the VPS (Ariel).
- [ ] Codex (ChatGPT) re-login on the VPS: brain is not ready until then.
- [ ] Check REPORT_TO / DRAFTS_TO / LEAD_TO in the VPS .env (typo address "harvery@" is not in the repo).
- [ ] PR #3 (private review web page) left open: overlaps #9 (Gmail Drafts review); Olivier to choose.
- [ ] First alerts run after the VPS pull may report existing prospect replies once (state key renamed replies_total -> prospect_replies).
- [ ] Windows CI failure on main (test uses an env var over the Windows limit).
