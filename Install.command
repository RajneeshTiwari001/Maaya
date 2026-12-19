#!/bin/bash
set -eu
umask 077
cd "$(dirname "$0")"
if ! xcode-select -p >/dev/null 2>&1; then
  echo "Finish installing Apple's Command Line Tools, then run this installer again."
  xcode-select --install
  exit 1
fi
if pgrep -x Maaya >/dev/null; then
  echo "Waiting for Maaya to quit. Use Command-Q in Maaya."
  for attempt in {1..15}; do
    if ! pgrep -x Maaya >/dev/null; then break; fi
    sleep 1
  done
  if pgrep -x Maaya >/dev/null; then echo "Quit Maaya and run again."; exit 1; fi
fi
if [ "$(uname -s)" = Darwin ] && [ "$(uname -m)" != arm64 ]; then echo "Open Terminal natively on Apple silicon."; exit 1; fi
mkdir -p "$HOME/Applications"
build=$(mktemp -d)
trap 'rm -rf -- "$build"' EXIT
app="$build/Maaya.app"
mkdir -p "$app/Contents/"{MacOS,Resources}
if ! xcrun --find swiftc >/dev/null; then echo "Swift compiler missing. Install current Apple Command Line Tools."; exit 1; fi
cp Info.plist "$app/Contents/"
cp Rules.js Badge.png Desktop.html Desktop.css Desktop.js Intelligence.js Studio.js "$app/Contents/Resources/"
echo "Building Maaya 9.0 for Apple silicon..."
xcrun swiftc -swift-version 5 -target arm64-apple-macos14.0 -O Common.swift Monitor.swift Desktop.swift Personal.swift Studio.swift main.swift -o "$app/Contents/MacOS/Maaya" -framework Cocoa -framework ScreenCaptureKit -framework Vision -framework AVFoundation -framework NaturalLanguage -framework UniformTypeIdentifiers -framework WebKit -framework UserNotifications -framework JavaScriptCore -framework CryptoKit
make_maaya_icon() {
  local icons="$build/Maaya.iconset" n
  mkdir -p "$icons" || return 1
  for n in 16 32 128 256 512; do
    sips -z "$n" "$n" Badge.png --out "$icons/icon_${n}x${n}.png" >/dev/null || return 1
    sips -z "$((n*2))" "$((n*2))" Badge.png --out "$icons/icon_${n}x${n}@2x.png" >/dev/null || return 1
  done
  iconutil -c icns "$icons" -o "$app/Contents/Resources/Maaya.icns" || return 1
  plutil -insert CFBundleIconFile -string Maaya.icns "$app/Contents/Info.plist"
}
make_maaya_icon || echo "Using the default app icon."
codesign --force --sign - "$app"
dest="$HOME/Applications/Maaya.app"
codesign --verify "$app"
echo "Testing focus rules and window layout..."
"$app/Contents/MacOS/Maaya" --self-test
for attempt in 1 2 3 4 5; do
  if ! pgrep -x Maaya >/dev/null; then break; fi
  sleep 1
done
if pgrep -x Maaya >/dev/null; then
  echo "Quit Maaya with Command-Q and run this update again."
  exit 1
fi
backup=""
if [ -e "$dest" ]; then
  id=$(/usr/libexec/PlistBuddy -c "Print :CFBundleIdentifier" "$dest/Contents/Info.plist")
  if [ "$id" != "io.github.maaya.desktop" ]; then echo "Different application detected. Stopping."; exit 1; fi
  root="$HOME/Library/Application Support/Maaya/Backups"
  mkdir -p "$root"
  backup="$(mktemp -d "$root/previous.XXXXXX")/Maaya.app"
  if [ "$(uname -s)" = Darwin ]; then
    defaults export io.github.maaya.desktop "$(dirname "$backup")/preferences.plist" 2>/dev/null || echo "No preferences snapshot available."
  fi
  mv "$dest" "$backup"
  echo "Previous version saved at $backup"
fi
if ! mv "$app" "$dest"; then
  if [ -n "$backup" ] && [ ! -e "$dest" ]; then mv "$backup" "$dest"; fi
  exit 1
fi
echo "Maaya 9 installed. Open Maaya from the Dock."
open "$dest"
