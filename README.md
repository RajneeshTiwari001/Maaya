# Maaya 9.0

A desktop study and coding assistant for Apple silicon Macs. Save where you stopped, ask for a hint on a specific line of code, and pick up the next day with a focused plan. Maaya can reply in Hinglish, Hindi or English.

![Maaya’s Today view with a coding goal, focus estimates and a study plan](docs/today.png)

*Desktop interface preview with sample data.*

## Get started

You need macOS 14 or later on Apple silicon and Apple Command Line Tools. The installer builds the app from source, signs it locally and runs an offline self-test before installing it in `~/Applications`. Review the installer before running it.

```sh
git clone https://github.com/RajneeshTiwari001/Maaya.git
cd Maaya
bash Install.command
```

For AI replies, start [Ollama](https://ollama.com/download/mac) and run `ollama pull gemma3:4b`. Open **Settings → Check again**, select the model and click **Test reply**. The planner, timers and rule-based code checks work without a model.

## Try a study session

1. In **Today**, choose a goal and start a focus timer.
2. In **Studio → Code**, select a source file, inspect a flagged line and try a boundary case. Choose **Ask for a hint** to send the displayed excerpt and your question to the local model.
3. Use **Save progress** to record the blocker and your next step. Next time, ask “Where was I?” or “Aaj ka plan”.

Studio also tracks internship follow-ups, summarizes YouTube Studio CSV exports and opens apps for coding or recording sessions.

## What leaves your Mac

- AI requests go to Ollama on the loopback interface. Choose a local model and review excerpts before sharing them. Code checks are heuristic and can miss mistakes.
- Account usernames start blank. Public profile checks and links contact external services on request. Maaya does not sign in to private accounts.
- Screen analysis and recording checks start off. If enabled, screen text is processed locally. Sending filtered screen text to Ollama requires a separate setting.
- Saved notes, checkpoints and imported summaries use local preferences. Avoid saving sensitive data.

## Development

The native shell uses Swift, AppKit and WebKit. The desktop UI uses HTML, CSS and JavaScript. See the [installation and testing guide](README.txt) for commands, permissions, backups and recovery. Installer simulations and browser checks still need to be followed by testing on a Mac.
