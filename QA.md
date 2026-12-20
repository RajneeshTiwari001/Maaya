# Maaya 1.0 RC3 | Local verification

RC3 keeps the same app identifier, activity schema and planner format. No real user history is included. See Tests/last-run.txt for the local suite output. The native macOS build has not been run here.

- Reproduced the inconsistent 0% and 100% RC2 scores using synthetic data approximating the screenshots. Today, Insights, Review and the PDF text now use productive seconds over active seconds. With 0.7 productive seconds in 369.2 active seconds all show under 1%. A category edit updates the calculation.
- Tested goal creation by button and Enter, validation errors, edit, checking, Done and Undo, reload, future scheduling, offline entries, fifth goal visibility, simulated failed write and retry. The exact cause of the original Mac goal failure is unconfirmed. The local bridge uses a temporary file. The installer now separately verifies the native save and completion path with isolated data on the target Mac.
- Tested reminder thresholds under controlled time, DND, permission states, greeting cooldown, ordinary YouTube and labelled Shorts/Reels. Real browser permission, route extraction on macOS and notification delivery need a device.
- Simulated installer rejection with exit 137. Existing installation remained in place. No security policy changes or hosted builds.

## Local review

Use CHROME=/path/to/chromium bash Tests/run.sh with Node, Python, Playwright and (on Linux) libjavascriptcoregtk-4.1. A separate browser-extension check uses Tests/extension.py with a full browser supporting unpacked MV3 extensions. It is NOT included in the green component suite.

- A carried goal formerly counted twice in a weekly report. The regression failed with 2 instead of 1. Counts now include a one-time goal once per period and retain late completion on its actual day.
- Recovery and continuous focus reset on excluded intervals. Late timers no longer silently count a long absence as completed. Updated the dashboard and reports to use the same active-time share.
- Two JS engines passed the same 20 new regressions. The existing 21 assertions and 300 seeded randomized overlap cases plus calendar boundaries were each run under Asia/Kolkata and America/New_York. The JS engine was tested in JavaScriptCore on Linux, not in macOS WebKit.
- Fixed a midnight edge in checkpoint coalescing after the stress test failed. In a synthetic run, 100,000 consecutive 30-second checkpoints from one app took 35 in-memory spans while preserving total time and original SQLite rows. The result is not representative of frequent switches or battery life.
- SQLite WAL snapshot reopened with 4,100 rows. Rollback script tested in temporary directories with a Python SQLite CLI stand-in. Tests cover invalid top-level planner JSON, corrupt database, mid-restore failure and success. Control-flow tests mock macOS installation utilities to exercise opening failure, an unrelated app and successful replacement.
- Chromium dashboard tested with a mock native bridge across 7 screens, 3 themes, 2 widths and a compact height. Additional tests cover focus nudges, schedule expiry, escaping, duplicate messages, goal state reload and export requests. The fixture is never loaded by the installed app.
- Extension worker logic handles invalid hosts, races, expiry, restart and write failures using mocks. The real worker did not register in the available Chromium headless shell. No live blocking claim.

## Unmet acceptance criteria

1. Compile, sign and run Tests/mac-check.sh on macOS with the supported Command Line Tools. Exercise real SQLite and WKWebView, permissions, login and native alerts. Verify the portrait and menu controls.
2. Exercise foreground switches, lock, display off, sleep/wake and idle intervals on a Mac. Measure CPU, battery and memory under realistic workload. Site reads are opt-in, approximate and may include private tabs.
3. Verify real Brave extension registration, timed blocking of a test domain and automatic unblocking. Safari has site tracking but no blocking. The extension timer is independent of app focus sessions.
4. Verify actual PDF pagination, CSV writing, upgrade and backup recovery with a disposable Mac account. Test VoiceOver, keyboard use and light and dark appearances. No cloud updater, App Store approval or notarization.
