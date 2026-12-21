#!/bin/bash
set -euo pipefail
umask 077
cd "$(dirname "$0")"
if [[ "$(uname -s)" != Darwin ]]; then echo "For Linux run bash start-linux.sh. For Windows open Start-Maaya.cmd. This installer is for macOS."; exit 1; fi
if pgrep -x Maaya >/dev/null; then echo "Quit Maaya with Command-Q, then retry."; exit 1; fi
export MAAYA_NO_OPEN=1
if [[ ! -d build/Maaya.app ]]; then bash build.sh; fi
codesign --verify --strict build/Maaya.app
echo "Checking SQLite, WebKit, goal creation and completion with isolated sample data..."
"build/Maaya.app/Contents/MacOS/Maaya" --maaya-self-test || {
  rc=$?
  echo "Startup check failed (status $rc). Existing installation left in place." >&2
  if [[ $rc == 137 ]]; then
    echo "Process killed. Check macOS Privacy & Security for a Maaya warning. See README.md before retrying." >&2
  fi
  exit "$rc"
}
mkdir -p "$HOME/Applications"
target="$HOME/Applications/Maaya.app"
stage="$(mktemp -d "$HOME/Applications/.maaya-stage.XXXXXX")"
prev=""
installed=0
finished=0
cleanup() {
  status=$?
  trap - EXIT
  if [[ $finished == 0 ]]; then
    if [[ $installed == 1 && -d "$target" ]]; then mv "$target" "$stage/failed.app"; fi
    if [[ -n "$prev" && -d "$prev/Maaya.app" && ! -e "$target" ]]; then
      mv "$prev/Maaya.app" "$target"
      echo 'Restored the previous app.'
    fi
  fi
  rm -rf "$stage"
  exit "$status"
}
trap cleanup EXIT
trap 'exit 1' HUP INT TERM
ditto build/Maaya.app "$stage/Maaya.app"
codesign --verify --strict "$stage/Maaya.app"
if pgrep -x Maaya >/dev/null; then echo 'Maaya is running. Close and retry.'; exit 1; fi
if [[ -e "$target" ]]; then
  ident=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$target/Contents/Info.plist")
  [[ "$ident" == com.maaya.discipline.prototype && ! -L "$target" ]] || { echo 'Different app or alias found. Stopping.'; exit 1; }
  prev="$(mktemp -d "$HOME/Applications/Maaya-previous.XXXXXX")"
  mv "$target" "$prev/Maaya.app"
  echo "Previous app kept in $prev"
fi
mv "$stage/Maaya.app" "$target"
installed=1
open "$target"
finished=1
