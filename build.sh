#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
if [[ "$(uname -s)" != Darwin ]]; then
  echo "This native build requires macOS. On Linux run bash start-linux.sh. On Windows open Start-Maaya.cmd." >&2
  exit 1
fi
mkdir -p build
app="$(pwd)/build/Maaya.app"
if [[ -e "$app" ]]; then
  echo "An existing build is present. Rename build/Maaya.app before rebuilding." >&2
  exit 1
fi
temp="$(mktemp -d "$(pwd)/build/.maaya.XXXXXX")"
trap 'rm -rf "$temp"' EXIT
bundle="$temp/Maaya.app"
mkdir -p "$bundle/Contents/MacOS" "$bundle/Contents/Resources"
iconset="$temp/Maaya.iconset"
mkdir -p "$iconset"
make_icon() {
  /usr/bin/sips -z "$2" "$2" Assets/Maaya.png --out "$iconset/$1.png" >/dev/null
}
echo "Preparing Maaya portrait icon..."
make_icon icon_16x16 16
make_icon icon_16x16@2x 32
make_icon icon_32x32 32
make_icon icon_32x32@2x 64
make_icon icon_128x128 128
make_icon icon_128x128@2x 256
make_icon icon_256x256 256
make_icon icon_256x256@2x 512
make_icon icon_512x512 512
make_icon icon_512x512@2x 1024
/usr/bin/iconutil -c icns "$iconset" -o "$bundle/Contents/Resources/Maaya.icns"
cp -R Web "$bundle/Contents/Resources/"
cp Info.plist "$bundle/Contents/Info.plist"
echo "Building Maaya 1.0 RC3..."
xcrun swiftc -swift-version 5 -target "$(uname -m)-apple-macosx13.0" \
  -module-name MaayaDiscipline -O Sources/*.swift \
  -framework AppKit -framework WebKit -framework ServiceManagement -framework UserNotifications -lsqlite3 -o "$bundle/Contents/MacOS/Maaya"
/usr/bin/codesign --force --sign - "$bundle"
mv "$bundle" "$app"
echo "Built: $app"
/usr/bin/codesign --verify "$app"
if [[ "${MAAYA_NO_OPEN:-0}" != 1 ]]; then open "$app"; fi
