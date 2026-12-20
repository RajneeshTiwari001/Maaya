#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
test "$(uname -s)" = Darwin
xcrun swiftc --version
for file in *.sh Tests/*.sh; do bash -n "$file"; done
plutil -lint Info.plist
MAAYA_NO_OPEN=1 bash build.sh
codesign --verify --strict build/Maaya.app
build/Maaya.app/Contents/MacOS/Maaya --maaya-self-test
