from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess,os,re,shutil,plistlib
src=Path.cwd()
meta=plistlib.loads(Path('Info.plist').read_bytes())
assert not meta['LSUIElement'] and meta['CFBundleVersion']=='900'
assert not any(k in meta for k in ('NSMicrophoneUsageDescription','NSSpeechRecognitionUsageDescription'))
with TemporaryDirectory() as td:
 tmp=Path(td);home=tmp/'new home';home.mkdir()
 bundle=tmp/'folder with spaces'
 shutil.copytree(src,bundle)
 script=(bundle/'Install.command').read_text().replace('/usr/libexec/PlistBuddy','PlistBuddy').replace('/opt/homebrew/bin /usr/local/bin','"$MOCK/bin"')
 (bundle/'Install.command').write_text(script)
 env=dict(os.environ,MOCK=td,HOME=str(home),TMPDIR=td,PATH=td+':'+os.environ['PATH'])
 for name in 'xcode-select pgrep xcrun codesign sips plutil iconutil PlistBuddy open'.split():
  tool=tmp/name;tool.parent.mkdir(exist_ok=True)
  body={
  'pgrep':'exit 1',
  'PlistBuddy':'echo "${BUNDLE_ID:-io.github.maaya.desktop}"',
  'xcrun':'''if [ "$1" = swiftc ]; then
      while [[ "$1" != -o ]]; do shift; done
      printf '#!/bin/bash\\nexit %s\\n' "${SIM_EXIT:-0}" >"$2"
      chmod 700 "$2"
    fi''',
  }.get(name,'exit 0')
  tool.write_text('#!/bin/bash\n'+body+'\n')
  tool.chmod(0o600 if '/' in name else 0o700)
 def install(*args,ok=True):
  r=subprocess.run(['bash',str(bundle/'Install.command'),*args],env=env,text=True,capture_output=True,timeout=12)
  assert (r.returncode==0)==ok,(r.stdout,r.stderr)
  return r.stdout
 assert 'Maaya 9 installed' in install()
 root=home/'Applications/Maaya.app/Contents'
 assert (root/'Resources/Badge.png').read_bytes()==Path('Badge.png').read_bytes()
 assert sorted(f.name for f in (root/'Resources').iterdir())==['Badge.png','Desktop.css','Desktop.html','Desktop.js','Intelligence.js','Rules.js','Studio.js']
 marker=root/'version';marker.write_text('working')
 env['SIM_EXIT']='1';install(ok=False)
 assert marker.read_text()=='working'
 env['SIM_EXIT']='0';env['BUNDLE_ID']='another.app';install(ok=False)
 assert marker.read_text()=='working'
 env['BUNDLE_ID']='io.github.maaya.desktop'
 assert 'download ho raha' not in install()
 data=home/'Library/Application Support/Maaya'
 assert len(list((data/'Backups').glob('*/Maaya.app/Contents/version')))==1
 print('Simulated install, backup and failure protections passed')
source='\n'.join(p.read_text() for p in [*Path('.').glob('*.swift'),Path('Install.command'),Path('Info.plist')])
for forbidden in ['AVAudioEngine','AVSpeech','whisper-cli','SFSpeech','import Speech','NSMicrophoneUsageDescription','NSSpeechRecognitionUsageDescription','setup_voice','-framework Speech']:
 assert forbidden not in source,forbidden
assert 'UNUserNotificationCenter' in source and '127.0.0.1:11434' in source
print('No speech tools or microphone usage in app or installer')
