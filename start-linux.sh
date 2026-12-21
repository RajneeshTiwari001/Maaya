#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
if ! python3 -I -c 'import sys; assert sys.version_info >= (3,10)' 2>/dev/null; then
  echo "Install Python 3.10 or newer with SQLite support and try again." >&2
  exit 1
fi
exec python3 -I Desktop/maaya.py "$@"
