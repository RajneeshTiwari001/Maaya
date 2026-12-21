#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
for script in *.sh Tests/*.sh; do bash -n "$script"; done
for file in Desktop/*.js Web/*.js BraveBlock/*.js; do node --check "$file"; done
python3 Tests/test_sql.py
python3 Tests/backup.py
python3 Tests/recovery.py
python3 Tests/installer.py
python3 Tests/desktop.py
if [[ "$(uname -s)" == Linux ]]; then python3 Tests/engines.py; fi
TZ=Asia/Kolkata node Tests/logic.cjs
TZ=America/New_York node Tests/logic.cjs
TZ=Asia/Kolkata node Tests/boundaries.cjs
TZ=America/New_York node Tests/boundaries.cjs
node Tests/block.cjs
node Tests/stress.cjs
python3 Tests/ui.py
python3 Tests/flows.py
python3 Tests/night.py
python3 Tests/saves.py
python3 Tests/popup.py

python3 Tests/rc3.py
python3 Tests/goals.py
python3 Tests/reminders.py
