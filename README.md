<p align="center">
  <img src="Assets/Maaya.png" alt="Maaya" width="104">
</p>
<h1 align="center">Maaya for Mac</h1>
<p align="center">See where your time goes. Plan a study session. Review your day.</p>
<p align="center">
  <strong><a href="https://github.com/RajneeshTiwari001/Maaya/archive/refs/heads/main.zip">Download Maaya for macOS (ZIP)</a></strong>
  · <a href="#install-on-macos">Install</a>
  · <a href="#troubleshooting">Troubleshooting</a>
  · <a href="docs/guide.md">User guide</a>
</p>

**1.0 RC3 · Release candidate · macOS 13 or later**

Maaya is a local productivity tracker with daily goals, focus timers and optional Hinglish reminders. The ZIP contains source code. The included installer builds the app on your Mac with Apple Command Line Tools. You don't need an account, Ollama or an AI model.

## Install on macOS

1. [Download the ZIP](https://github.com/RajneeshTiwari001/Maaya/archive/refs/heads/main.zip) or use **Code → Download ZIP** on GitHub. Save it in **Downloads**.
2. Double-click `Maaya-main.zip` in Finder if your browser didn't extract it. Open the resulting **Maaya-main** folder and check that it contains [install.sh](install.sh).
3. **Updating an existing tracker?** Use **Settings → Back up now**, then press **⌘Q** to quit Maaya. Use a freshly extracted folder to avoid reusing an older build.
4. Open **Terminal**. If Apple Command Line Tools are missing, run `xcode-select --install` and finish the installation first. [Apple's setup guide](https://developer.apple.com/documentation/xcode/installing-the-command-line-tools/)
5. Review [the installer](install.sh) and [build script](build.sh). Run these commands together.

```bash
cd "$HOME/Downloads/Maaya-main" && bash install.sh
```

**Different folder name?** Type `cd ` with a trailing space in Terminal, drag the extracted folder into Terminal, press Return, then run `bash install.sh`.

The installer compiles and locally signs Maaya. It checks SQLite, dashboard startup, saving a goal and marking it complete using temporary data. Look for this message before the app opens.

```text
Native SQLite, WebKit and goal save + completion passed
```

Maaya installs in `~/Applications/Maaya.app`. To reopen it, use Finder or run `open "$HOME/Applications/Maaya.app"`. Closing the window leaves tracking on. Use the menu bar to reopen or pause it. **⌘Q stops tracking.**

<details>
<summary>Install with Git instead</summary>

Clone into a new folder and run the same installer.

```bash
git clone https://github.com/RajneeshTiwari001/Maaya.git Maaya-RC3
cd Maaya-RC3 && bash install.sh
```

</details>

## Your first session

| Open | Try this |
| --- | --- |
| **Today** | Check active time and categorize apps marked Unknown. |
| **Goals** | Add a study goal, mark it Done and use Undo if needed. |
| **Focus** | Start a Pomodoro, deep work session, exam timer or break. |
| **Activity** | Review app switches, set categories or exclude an app from future tracking. |
| **Insights & Review** | Compare days, check progress and export CSV or PDF. |
| **Settings** | Set your name, reminder times and distraction budget. Save changes before testing notifications. |

**Productivity** is time marked Productive divided by all active time. Neutral and Unknown count toward active time. Idle time and Maaya itself are excluded.

## What gets recorded?

App tracking starts when Maaya launches. App names, identifiers and time intervals stay on your Mac in `~/Library/Application Support/Maaya-Discipline/`. Goals and settings live in `planner.json`. Local backups are unencrypted.

Website tracking is off by default. With permission, Maaya reads the active Safari or Brave tab URL and keeps the domain plus a Shorts or Reels label when recognized. Private tabs may be included. Maaya does not save page text, full URLs, screenshots or keystrokes. The [optional Brave extension](BraveBlock/) has its own blocking timer.

## Troubleshooting

| Symptom | What to do |
| --- | --- |
| `No such file or directory` | Extract the ZIP first. Use the folder-drag method above and run `ls` to check for `install.sh`. |
| `xcrun` or Swift is missing | Run `xcode-select --install`. After setup, check `xcrun swiftc --version`. |
| `Killed: 9` or exit 137 | Check **System Settings → Privacy & Security** for a Maaya message. The exit code alone doesn't identify the cause. See the security note below. |
| Maaya is already running | Quit the older copy with **⌘Q** and retry `bash install.sh`. |
| A different app already exists | The installer refuses an unrelated app at the destination. Check the existing copy in Finder before moving anything. |
| Only browser names appear | Turn on **Read active Safari and Brave domains**, save, allow Automation access and visit a web page. Earlier app-only time remains unchanged. |
| No reminders appear | Enable reminders, turn off Maaya's Do not disturb, resume tracking and use **Settings → Reminder check**. Check macOS notification permissions. |

**Security note** — This is a locally signed, unnotarized test build. If macOS reports an unidentified developer, review the code and [Apple's guidance](https://support.apple.com/en-us/102445) before deciding whether to allow this app. Keep Gatekeeper enabled. Stop if macOS warns about malware or damage. If you approve and open the build, quit it with **⌘Q** and rerun `bash install.sh` to finish the checks.

## Updates, recovery and testing

The installer keeps a previous matching app in a separate folder under `~/Applications`. Tracker updates reuse the local database and planner. For restoration instructions and timer limitations, see the [user guide](docs/guide.md).

The [test notes](QA.md) and [local test results](Tests/last-run.txt) cover the release candidate. Native notifications, sleep and wake behavior, battery use and live browser integration still need testing on macOS.

[Report a problem](https://github.com/RajneeshTiwari001/Maaya/issues) with the macOS version, steps and first error line. Remove personal paths and activity details before posting. Never attach your planner, database or backups.

Looking for the earlier AI assistant? Its [9.0 source and original instructions](https://github.com/RajneeshTiwari001/Maaya/tree/499cac384440f9e168491a1994c119dbaa035515) remain in the project history. The tracker uses a separate version series.
