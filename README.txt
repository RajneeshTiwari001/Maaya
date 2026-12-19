Maaya 9.0 • Desktop assistant for Apple silicon
Apple silicon • macOS 14 or later • Apple Command Line Tools

QUICK START

1. Quit the old Maaya. Extract the complete ZIP in Downloads.
2. In Terminal, type bash followed by a space. Drag Install.command from
   the extracted folder into Terminal, then press Return.
3. If Apple offers Command Line Tools, complete that installation and run
   the same command again. No admin installer or API key is bundled.
4. The installer compiles Maaya, signs it locally, checks the signature,
   then starts the real app in offline self-test mode. The rules and a
   two-way desktop message must pass before an existing app is replaced.
5. Open Settings. Choose Check again to find your Ollama models. The default
   is gemma3:4b. If Ollama is missing, use Get Ollama, install the Mac app,
   start it, then run ollama pull gemma3:4b in Terminal. The model download
   is separate. Pick an installed local chat model.
   Ready means the model name was found. Click Test reply to request a
   short response and measure the time.

The application lives in ~/Applications/Maaya.app. It has a Dock icon.
Close the window to keep using timers and optional background checks.
Reopen from the Dock. Command-Q stops everything. No launch-at-login service.
Screen and file checks start off on
a fresh install. The interface is English and replies default to Hinglish.

NEW IN MAAYA 9

Pick up a session • Choose Save progress on Today. Record what you tried,
what blocked you and what to do next. Memory keeps the latest 40 checkpoints.
Resume sets your daily goal to the saved next step and starts a 25-minute
timer when there is no active timer. Ask "where was I?" or "aaj ka plan".

Recall • Memory lets you choose language and coaching style. With context
enabled, chat can retrieve up to three relevant notes or checkpoints.
Maaya uses local English sentence matching where available and falls back
to keyword matches. Use the pin control to save useful chat text. Check
and edit the result in Memory. Only save details you want to keep.

Studio → Code • Choose up to five small UTF-8 source files (120 KB each).
The local checks suggest lines and boundary cases to investigate. They
are heuristics and can miss bugs. Maaya does not run or change your code.
Inspect the excerpt before choosing Ask for a hint. This passes the
numbered excerpt and question to the selected Ollama model. Use a local
model that supports JSON schema responses. The app checks line references
but cannot guarantee the reasoning. Avoid secrets even with filtering on.
Discard removes the source selection. Clear chat to remove review replies.

Studio → Internships • Track up to 150 opportunities. Log stage, skills
and optional follow-up time. Reminders run while Maaya is active. Ask for
interview practice to share the company, role and skills with your local
model. Maaya does not apply or message anyone.

Studio → YouTube • Unzip your English YouTube Studio export and choose
the per-video Table data CSV (UTF-8, up to 1.5 MB). Include Video title
and Views. Watch time (hours) and Subscribers are optional. Only a summary
and leading titles are saved on this Mac. Import a fresh export to update.
Plan a video requests a suggestion based on the summary.

Studio → Routines • Launch a coding session, internship work or recording
setup. Existing timers are preserved. Start OBS recording yourself.
Show briefing pulls together checkpoints, reviews, tasks and follow-ups.

Battery saver • Settings reduces screen checks to about every 50 seconds,
skips AI screen classification and uses keyword recall while Battery saver
or macOS Low Power Mode is active. Insights can suggest a focus hour based
on recent estimated activity after at least three tracked days. You can
clear hourly history separately.

USING THE DESKTOP

Today • Edit the daily goal. Start a timer or open VS Code with a focus
timer. This keeps an existing timer. Your goal stays until you edit it.
The visual is drawn locally once. There is no continuous animation loop.

Ask Maaya • Command-K opens chat. Return sends, Shift-Return adds a line.
Paste a code sample or link. Stop cancels a pending request. The last 40
messages stay in memory. The model sees up to three recent exchanges, with
context reset on topic changes. Check AI replies before relying on them.
Try these local commands, including when Ollama is unavailable.

  next step
  task: Trace event bubbling
  remind me in 30 min to revise Java arrays
  focus 45
  yaad rakho: Java mein edge cases pehle check karne hain
  memory
  screen check
  review

Planner • Command-N adds a task. Set a local date and time for an optional
reminder. A timer measures elapsed time, not actual work. Reminders run
while the app is running and awake. Missed deadlines may appear on resume.
Check off a learning task and choose Again for tomorrow or Got it for
3, 7, 14 and 30 day intervals. The next-step command prioritizes imminent
reminders, then due reviews and pending tasks. Suggested practice advances
as you complete exercises. It does not infer mastery from time on screen.

Insights • Review estimated focus, creator work and entertainment. The
seven-day chart leaves unmeasured days blank. Export saves a text review,
goal and task summary to a location you choose. A daily review can appear
after 11 pm while coaching is enabled and measurements are available.

Accounts • Add your own usernames first. Leave a username blank to remove it.
Check queries a public page or endpoint using only the username
or resource identifier. Open uses the default browser. You can edit each
handle. Changing an account clears its local text snapshot. No account
passwords, cookies, tokens, private repositories, inboxes or analytics
credentials are imported. There is no account polling or automatic posting.

  GitHub • Public profile metadata. Paste a public repo URL for its summary.
  YouTube • Up to six public titles or public metadata for a video link.
  LinkedIn • A public preview when available. Login walls are common.
  LeetCode • Public totals, rank and up to five different accepted problems
  from the latest 15 entries. This cannot establish new solves or streaks.
  GeeksforGeeks • Matching public profile only. Legacy /user/ links and
  /profile/ links are supported. Layout changes may prevent validation.

If a source fails, paste selected text in Add snapshot. Clear and save to
remove it. Up to 1,500 characters per account are stored. Matching prompts
can use excerpts of up to 700 per source, 1,400 total. Try asking for a
LinkedIn draft or three Shorts ideas. Snapshots are user-supplied context,
not verified live statistics. Public previews are temporary. Never store
passwords or sensitive material in snapshots, goals, tasks or notes.

Memory • Edit the profile and up to 30 short notes. Personalization can be
switched off. Explicit memory commands and review requests still work.
Local preferences are ordinary macOS app preferences, not a secret vault.

Settings • Command-comma opens controls. Launch OBS and YouTube Studio
together to mute coaching for 30 minutes. No automated recording, upload,
publishing or execution of generated shell commands. Quiet keeps requested
timers and reminders. Turn off banners before sharing your screen. Pause
stops new checks, stops chat and clears the session. Lock and sleep clear
temporary conversation state and suspend checks. No microphone or voice.

SCREEN AND RECORDINGS

If enabled, allow screen capture in System Settings, then restart Maaya if
needed. After switching away from Maaya, one unambiguous foreground window
is sampled about every 30 seconds. OCR is local. No screenshots or raw OCR
transcripts are saved. Screen check shows a recent category and a recognized
error hint, never the text. An optional switch sends filtered ambiguous OCR
only to your loopback Ollama endpoint. Keep it off for lowest model use.
Private window filters are best effort. Pause before opening sensitive data.
Idle, ambiguous and multiple windows may be skipped. Estimates can be wrong.
Distraction prompts use a configurable threshold with a cooldown. A recurring
recognized coding error can trigger a hint after about three minutes.

Recording estimates examine today's likely saved files in Desktop and Movies,
plus supported files in an optional dedicated folder. Maaya reads duration
metadata and some container headers. File hashes and measured durations stay
local. Copies, edits, hidden folders, unusual names, active files and damaged
media can affect totals. This does not measure live stream duration.

UPDATING AND RECOVERY

Settings → Choose update checks the version and bundle identifier of an
extracted newer source folder. It asks before opening Install.command.
This is a manual local update. A version check does not authenticate code.
Only run releases you trust. No background downloads or silent replacement.
The installer retains previous builds and available preference snapshots in
~/Library/Application Support/Maaya/Backups. These copies can include older
local notes. To roll back, quit Maaya and restore the previous Maaya.app
from that folder to ~/Applications. Keep the newer copy somewhere safe.

VALIDATION

The repository has executable checks. Run from the source root.

  node tests/rules.cjs
  node tests/profiles.cjs
  node tests/coach.cjs
  node tests/intelligence.cjs
  swiftc -swift-version 5 Personal.swift tests/workspace.swift -o /tmp/maaya-workspace-test
  /tmp/maaya-workspace-test
  python3 tests/brain.py
  python3 tests/native.py
  python3 tests/install.py
  python3 tests/syntax.py
  python3 tests/jsc.py
  python3 tests/desktop.py

Native tests compile portable Swift code. The optional command
python3 tests/brain.py --live also uses a running local Ollama instance
with gemma3:4b and a synthetic Java example. Installer tests simulate system
tools. Syntax checks use tree-sitter and tree-sitter-swift. JavaScriptCore
tests use libjavascriptcoregtk-4.1 on Linux. Desktop tests require Playwright
with Chromium and WebKit and use a simulated native message transport.
No CI workflow is installed.

On a real Mac, verify the window, Command-V, Ollama generation, screen
permission, notification delivery, sleep/resume, an actual OBS recording,
battery use and a relaunch. A development build on Linux cannot validate
these macOS services. If the native check fails, keep the Terminal error.
