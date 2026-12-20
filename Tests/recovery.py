"""Exercise the real rollback script on disposable data using Python SQLite as CLI."""
import tempfile,os,subprocess,sqlite3,pathlib,shutil
here=pathlib.Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory(prefix='restore fixture ') as tmp:
 home=pathlib.Path(tmp)
 root=home/'Library/Application Support/Maaya-Discipline'
 source=root/'Backups/2026-12-20'
 source.mkdir(parents=True)
 def make(name,text):
  f=home/name
  f.write_text(text)
  f.chmod(0o700)
 make('pgrep','#!/bin/bash\nexit 1')
 make('sqlite3','''#!/usr/bin/env python3
import sqlite3,pathlib,sys
db=sqlite3.connect(sys.argv[2])
db.create_function('readfile',1,lambda name:pathlib.Path(name).read_bytes())
for row in db.execute(sys.argv[3]):print(row[0])
''')
 make('mv','''#!/bin/bash
if [[ "$1" == */.restore.*/planner.json && "$2" == . && -e "$HOME/fail" ]]; then exit 73; fi
exec /bin/mv "$@"
''')
 def populate(parent,value):
  with sqlite3.connect(parent/'activity.sqlite3') as db:
   db.execute('create table activity(id,app_id,app_name,started,ended)')
   db.execute('insert into activity values(1,?,?,10,12)',(value,value))
  db.close()
  (parent/'planner.json').write_text('{"name":"'+value+'"}')
 def verify(name):
  with sqlite3.connect(root/'activity.sqlite3') as db:
   assert db.execute('select app_name from activity').fetchone()[0]==name
  db.close()
  assert (root/'planner.json').read_text()=='{"name":"'+name+'"}'
 def run(success):
  result=subprocess.run(['bash',here/'restore.sh',source.name],env=dict(os.environ,HOME=tmp,PATH=tmp+':'+os.environ['PATH']),capture_output=True)
  assert (result.returncode==0)==success,result.stderr
 populate(root,'original');populate(source,'new')
 (home/'fail').touch()
 run(False);verify('original')
 (home/'fail').unlink()
 (source/'planner.json').write_text('[]')
 run(False);verify('original')
 (source/'planner.json').write_text('{"name":"new"}')
 run(True);verify('new')
 (source/'activity.sqlite3').write_bytes(b'broken')
 run(False);verify('new')
 print('Restore checks passed: copy failure, invalid JSON shape, success, corrupt DB')
