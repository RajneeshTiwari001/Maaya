<p align="center">
  <img src="Assets/Maaya.png" width="108" alt="Maaya">
</p>
<h1 align="center">Maaya</h1>
<p align="center">Plan your study sessions, track distractions and review your day.</p>
<p align="center">
  <strong><a href="https://github.com/RajneeshTiwari001/Maaya/archive/refs/heads/main.zip">Download Maaya · macOS, Windows &amp; Linux (ZIP)</a></strong>
</p>
<p align="center">
  <a href="#install-on-macos">macOS</a> · <a href="#start-on-windows">Windows</a> · <a href="#start-on-linux">Linux</a> · <a href="#troubleshooting">Troubleshooting</a>
</p>

Maaya is a local productivity tracker with daily goals, repeat habits, focus timers, optional Hinglish reminders and activity reports. It works without an account, AI model or cloud service.

## Download and choose your platform

1. **[Download the latest ZIP](https://github.com/RajneeshTiwari001/Maaya/archive/refs/heads/main.zip)** or choose **Code → Download ZIP** on GitHub.
2. Extract the **whole** archive. Open the folder containing `README.md`, usually `Maaya-main`. Keep the folders together.
3. Follow the instructions for your computer. This is a source package. It contains the Mac build scripts and Python launchers for Windows and Linux. Opening `Web/index.html` by itself skips the launcher and cannot save your work.

| Computer | Requirements | How to start |
| --- | --- | --- |
| [macOS](#install-on-macos) · native 1.0 RC3 | macOS 13+ and Apple Command Line Tools | Run `bash install.sh` in the extracted folder |
| [Windows](#start-on-windows) · preview | Windows 10/11, Python 3.10+ and a modern browser | Double-click `Start-Maaya.cmd` |
| [Linux](#start-on-linux) · preview | Python 3.10+ with SQLite and a modern browser | Run `bash start-linux.sh` in the extracted folder |

Every edition supports goals, offline work, focus timers, categorization, daily to yearly reviews, CSV export and local backups. The desktop previews use the same dashboard as the Mac app.

| Capability | macOS | Windows | Linux |
| --- | --- | --- | --- |
| App and idle tracking | Native, starts at launch | Start tracking in the dashboard | X11 with compatible window manager |
| Manual activity timer | Use offline work for manual entries | Optional manual mode | Default on Wayland or when X11 detection is unavailable |
| Safari and Brave domain tracking | Optional | Unavailable | Unavailable |
| Reminders | macOS notifications | In the dashboard | In the dashboard |
| PDF reports | Save PDF | Browser print dialog | Browser print dialog |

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

## Start on Windows

1. Install [Python 3.10 or newer for Windows](https://www.python.org/downloads/windows/) if needed. Check that `py -3 --version` or `python --version` works in a new terminal.
2. Right-click the ZIP and choose **Extract All**. Open the extracted folder and double-click [Start-Maaya.cmd](Start-Maaya.cmd). Keep the console open.
3. Click **Open dashboard**, then **Start tracking**. Switch between two apps for a minute and check **Activity**.

You can also open PowerShell in the extracted folder and run the following command. If you prefer to name and time your own activities, append `--manual`.

```powershell
py -3 -I .\Desktop\maaya.py
```

## Start on Linux

Extract the ZIP, open a terminal in the folder containing `start-linux.sh` and run the following commands. No pip packages or administrator access are needed to run Maaya.

```bash
python3 --version
bash start-linux.sh
```

- **X11** — Click **Start tracking**. Automatic tracking uses the window manager’s active window and application class, plus `libX11.so.6` and `libXss.so.1` for desktop access and idle detection.
- **Wayland or manual mode** — Click **Start activity**, enter a name such as Study and click **Stop activity** when finished. The timer includes idle time. Categorize it under **Activity** to include it in your productivity score. To use this mode on X11, run `bash start-linux.sh --manual`.

## Using the Windows and Linux previews

- Maaya opens a dashboard in your default browser on `127.0.0.1`. If it does not open, paste the full private link from the terminal into a current browser. Keep the link private and use only one tab. A new link is generated on each launch.
- Tracking starts paused. Automatic mode samples foreground app names roughly once per second, so very short switches may be missed. Some protected apps may be unavailable. Browser totals include the dashboard. Pages and domains are not read.
- Keep the tab open for reminders and scheduled focus sessions. Browser sleep or background throttling can delay them. Use **Review → Print / PDF** and choose Save as PDF if your browser offers it.
- **Closing the tab leaves the tracker running.** Use **Quit** in the dashboard or **Ctrl+C** in the terminal to stop it. Reopen with the same launcher. Changes of activity and one-minute checkpoints save automatically. A forced shutdown may lose the latest interval.
- The planner and history share a local `maaya.sqlite3` database. On Windows, open `%LOCALAPPDATA%\Maaya` in File Explorer. On Linux, open `~/.local/share/maaya` or `$XDG_DATA_HOME/maaya` if configured. Data stays separate from the native Mac app and does not sync between devices.
- **Settings → Back up now** saves an unencrypted snapshot under `Backups` in that folder. To restore, quit Maaya, keep a copy of your current database and copy the selected snapshot into the data folder as `maaya.sqlite3`. Before updating, back up and quit, then extract the new ZIP into a fresh folder.

## Your first session

| Open | Try this |
| --- | --- |
| **Today** | Check active time and categorize apps marked Unknown. |
| **Goals** | Add a study goal, mark it Done and use Undo if needed. |
| **Focus** | Start a Pomodoro, deep work session, exam timer or break. |
| **Activity** | Review app switches, set categories or exclude an app from future tracking. |
| **Insights & Review** | Compare days, check progress and export CSV or PDF. |
| **Settings** | Set your name, reminder times and distraction budget. Save changes before testing notifications. |

**Productivity** is time marked Productive divided by all active time. Neutral and Unknown count toward active time. Detected idle time is excluded. The native Mac app also excludes itself. Unclassified activities stay Unknown until you select a category.

## What gets recorded on macOS?

App tracking starts when Maaya launches. App names, identifiers and time intervals stay on your Mac in `~/Library/Application Support/Maaya-Discipline/`. Goals and settings live in `planner.json`. Local backups are unencrypted.

Website tracking is off by default. With permission, Maaya reads the active Safari or Brave tab URL and keeps the domain plus a Shorts or Reels label when recognized. Private tabs may be included. Maaya does not save page text, full URLs, screenshots or keystrokes. The [optional Brave extension](BraveBlock/) has its own blocking timer.

## Troubleshooting

**Windows and Linux**

| Symptom | What to do |
| --- | --- |
| The launcher closes or Python is missing | Open a terminal in the extracted folder and run the command for your platform. Check the Python version and SQLite support. On Windows, use `python` if `py -3` is unavailable. |
| Browser shows a blank page or cannot connect | Keep the launcher open and use its current private link. An old bookmark or the HTML file cannot connect. |
| Another instance is running | Reopen the private link from the original terminal or stop that instance with Ctrl+C. |
| Automatic tracking is unavailable | Use manual mode. On Linux check `echo "$XDG_SESSION_TYPE"` and the X11 requirements above. |
| Changes conflict across tabs | Copy outstanding edits, close extra tabs and reload before reapplying them. |

**macOS**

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

## macOS updates and recovery

The installer keeps a previous matching app in a separate folder under `~/Applications`. Tracker updates reuse the local database and planner. For restoration instructions and timer limitations, see the [user guide](docs/guide.md).

## Testing and feedback

Run `python3 Tests/desktop.py` with Python 3.10+ and Node.js 20+ to check the desktop launcher, local API, persistence, manual timer, backup and restart with temporary data. Node is only needed for tests. These tests ran on Linux with a simulated dashboard DOM and simulated Windows and X11 app readings. Live Windows, live X11 and full browser interaction still need verification. Both desktop launchers are previews.

The macOS [test notes](QA.md) and [local test results](Tests/last-run.txt) cover the release candidate. Native notifications, sleep and wake behavior, battery use and live browser integration still need testing on macOS.

[Report a problem](https://github.com/RajneeshTiwari001/Maaya/issues) with your OS version and session type, steps and first error line. Remove personal paths and activity details before posting. Never attach your planner, database or backups.

Looking for the earlier AI assistant? Its [9.0 source and original instructions](https://github.com/RajneeshTiwari001/Maaya/tree/499cac384440f9e168491a1994c119dbaa035515) remain in the project history. The tracker uses a separate version series.
