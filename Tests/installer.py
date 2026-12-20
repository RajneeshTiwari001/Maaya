from pathlib import Path
import subprocess,tempfile,os,shutil
base=Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory(prefix="installer test ") as tmp:
 root=Path(tmp)
 dst=root/'Applications/Maaya.app'
 dst.mkdir(parents=True)
 (dst/'original').touch()
 source=root/'build/Maaya.app/Contents/MacOS'
 source.mkdir(parents=True)
 def tool(name,body):
  f=root/name
  f.write_text('#!/bin/bash\n'+body+'\n')
  f.chmod(0o700)
 tool('uname','echo Darwin')
 tool('pgrep','exit 1')
 tool('codesign','exit 0')
 tool('ditto','cp -R "$1" "$2"')
 tool('build/Maaya.app/Contents/MacOS/Maaya','[[ "$1" == --maaya-self-test ]]')
 tool('PlistBuddy','echo com.maaya.discipline.prototype')
 tool('open','[[ "$FAIL" != yes ]]')
 (root/'install.sh').write_text((base/'install.sh').read_text().replace('/usr/libexec/PlistBuddy','PlistBuddy'))
 def run(fail):
  return subprocess.run(['bash',root/'install.sh'],env=dict(os.environ,HOME=tmp,PATH=tmp+':'+os.environ['PATH'],FAIL=fail),capture_output=True)
 tool('build/Maaya.app/Contents/MacOS/Maaya','exit 137')
 blocked=run('no')
 assert blocked.returncode==137 and b'Existing installation left in place' in blocked.stderr and (dst/'original').exists()
 tool('build/Maaya.app/Contents/MacOS/Maaya','[[ "$1" == --maaya-self-test ]]')
 assert run('yes').returncode!=0 and (dst/'original').exists()
 tool('PlistBuddy','echo foreign.app')
 assert run('no').returncode!=0 and (dst/'original').exists()
 tool('PlistBuddy','echo com.maaya.discipline.prototype')
 assert run('no').returncode==0 and (dst/'Contents/MacOS/Maaya').exists()
 assert len(list(root.glob('Applications/Maaya-previous.*/Maaya.app/original')))==1
 print('Installer control flow checks passed with simulated Mac commands')
