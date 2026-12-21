# Using Maaya on macOS

[Download and installation](../README.md) · [Windows and Linux guide](../README.md#using-the-windows-and-linux-previews)

## Check your setup

Open Goals, choose today and click + New goal. Enter a title and save. Wait for the saved message. Use Done and verify the completion survives a restart. Undo should return it to pending. Future dates show Upcoming. Offline minutes are separate. A failed save shows an error and Retry save. Keep the app open until saved.

The alert test is in Settings → Reminder check. Save reminders first, disable Maaya DND and resume tracking. For website classification, turn on Read active Safari and Brave domains and save. Visit a Short or Reel in the foreground, then check Settings for the last browser read result. Ordinary YouTube pages remain unclassified unless manually labelled. Older browser-only activity cannot be split into websites retroactively. Categorize changes all entries with the selected identifier.

## First session

1. Set your name, idle timeout, distraction budget, theme, accent and optional reminders in Settings. Save before switching pages. Notifications, login registration and site access may require macOS approval. The app starts recording application use when launched.
2. Set categories on Activity. Known developer apps have starter rules. Other sites, including ordinary YouTube videos, stay Unknown unless you classify them. Changes affect past reports. Productivity is productive time divided by total active time, including Neutral and Unknown. Unknown is unclassified, not necessarily wasted time. All reports use the same percentage. Maaya itself is ignored. Exclusions apply going forward.
3. Goals supports priorities, repeat intervals and daily habits. Plan minutes are compared with productive screen time and separately logged offline work. Time is tracked by app or site, so it cannot be attributed to individual goals. Once-only goals can carry forward into today. Editing or deleting a routine affects previous reviews.
4. Focus offers a configurable Pomodoro, deep work, exam and break timers. One daily start time is supported. Timers use wall time, including sleep. Session history records timer completion, not proof of attention. Alerts are Hinglish templates. They rely on Maaya running, the dashboard process responding and system permission. Relax suppresses distraction alerts. DND suppresses Maaya notifications. When night review is set earlier than morning, it covers yesterday through now. A missed review expires after 90 minutes or the next day boundary, whichever comes first. Night and Sunday prompts open no files automatically. Select Week or Month in Review to see the summary.
5. Insights shows history and a 12-week grid. Select a bar or cell to inspect a day. Review exports an app/site CSV and a summary PDF. Small use intervals can round down to zero in displayed durations.
6. The optional BraveBlock folder is a separate local browser extension. On Brave's extensions page enable Developer mode, Load unpacked, choose BraveBlock and keep that directory in place. Pin its icon, type domains without protocols, choose minutes and start. It blocks matching new main-page requests only. Existing tabs and single-page navigation can bypass it. It clears on restart. The extension has its own timer. Safari blocking and system-wide blocking are not provided.
7. Site tracking is separate from blocking. Automation reads the foreground Safari/Brave URL about every six seconds and keeps a domain and optional Shorts/Reels label only. Private windows may be included. Skip this on sensitive sessions. Site time replaces the corresponding browser interval. Access refusal or unsupported pages fall back to the app. Some short switches can be missed or assigned to the previous site. No screenshots, titles, page text, keystrokes or full URLs are stored by the app.

## Local data & recovery

The app reuses `~/Library/Application Support/Maaya-Discipline/activity.sqlite3` and the existing bundle ID from 0.1. The table schema is unchanged. New idle and domain entries share the activity table. An old version may show these as apps. Planner and preferences use planner.json. macOS defaults hold pause state. A pending interval of about 30 seconds can be lost on a crash. Gaps over five seconds close the interval at the previous sample. Idle begins after the configured threshold. Long reading or videos can appear idle. Time before the threshold counts as active. Lock detection is best effort.

Daily snapshots use SQLite VACUUM INTO and a copy of planner data, retained for seven UTC dates. Manual snapshots are separate. Backups are local and unencrypted. Keep your own separate backup for disk failure. To restore, quit Maaya, run `bash restore.sh` without arguments to list snapshots and repeat with one folder name. It verifies SQLite integrity and JSON syntax and moves current files into a before-restore folder before copying. It does not restore system permissions or pause state.

## Release verification

See [verification notes](../QA.md). A successful installer self-test checks startup, SQLite insert/read, the JavaScript bridge and dashboard rendering. It does not certify battery impact, sleep/wake, app switches, notifications or browser integration.

## First five minutes of testing

- Wait for the installer to print “Native SQLite, WebKit and goal save + completion passed”. A build or smoke test failure stops installation. Keep the first error line for debugging.
- Check tracking is active. Work in Safari for 20 seconds, then Finder for 20 seconds. Open Activity and check both entries. Maaya's own time is excluded.
- Pause, use another app, then resume. Check the paused interval did not appear. Close the window and reopen from the menu bar.
- Set Pomodoro to one minute, enable reminders, allow notifications, and start a session. Check that one completion appears. Turn on Do not disturb and verify the next alert is suppressed.
- Try a short sleep and wake. Check that sleep time is not recorded. Make a manual backup before experimenting with data restore.
