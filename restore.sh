#!/bin/bash
set -euo pipefail
umask 077
if pgrep -x Maaya >/dev/null; then echo "Quit Maaya first."; exit 1; fi
root="$HOME/Library/Application Support/Maaya-Discipline"
cd "$root"
if [[ $# != 1 || ! "$1" =~ ^[0-9TZ-]+$ ]]; then echo "Use bash restore.sh followed by a listed backup name"; ls Backups; exit 1; fi
dir="Backups/$1"
[[ -d "$dir" && ! -L "$dir" && -f "$dir/activity.sqlite3" && -f "$dir/planner.json" ]]
work="$(mktemp -d "$root/.restore.XXXXXX")"
old=""
complete=0
prepare=0
cleanup() {
  rc=$?
  trap - EXIT
  if [[ "$complete" == 0 && -n "$old" ]]; then
    echo "Restore interrupted. Rolling back from $old" >&2
    if [[ "$prepare" == 1 ]]; then
      for name in activity.sqlite3 planner.json; do
        if [[ -f "$name" ]]; then mv "$name" "$work/rejected-$name"; fi
      done
    fi
    for name in activity.sqlite3 activity.sqlite3-wal activity.sqlite3-shm planner.json; do
      if [[ -f "$old/$name" ]]; then mv "$old/$name" "$name"; fi
    done
  fi
  rm -rf "$work"
  exit "$rc"
}
trap cleanup EXIT
trap 'exit 1' HUP INT TERM
cp "$dir/activity.sqlite3" "$dir/planner.json" "$work/"
check() {
  [[ "$(sqlite3 -readonly "$1/activity.sqlite3" 'PRAGMA integrity_check;')" == ok ]] || return 1
  sqlite3 -readonly "$1/activity.sqlite3" 'SELECT id,app_id,app_name,started,ended FROM activity LIMIT 0;' || return 1
  [[ "$(sqlite3 -readonly :memory: "SELECT json_type(CAST(readfile('$1/planner.json') AS TEXT));")" == object ]] || return 1
}
check "${work##*/}"
if pgrep -x Maaya >/dev/null; then echo "Close Maaya and retry."; exit 1; fi
old="$(mktemp -d "$root/before-restore.XXXXXX")"
for name in activity.sqlite3 activity.sqlite3-wal activity.sqlite3-shm planner.json; do
  if [[ -e "$name" ]]; then mv "$name" "$old/"; fi
done
prepare=1
mv "$work/activity.sqlite3" .
mv "$work/planner.json" .
check .
complete=1
echo "Restored. Original files kept at $old"
