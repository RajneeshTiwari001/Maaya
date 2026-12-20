from pathlib import Path
import sqlite3,tempfile,unittest,re
source=(Path(__file__).resolve().parents[1]/'Sources/ActivityStore.swift').read_text()
schema=re.findall(r'"""(.*?)"""',source,re.S)[0]
query=re.search(r'let query = "(SELECT id,.*?)"',source).group(1)
class Recovery(unittest.TestCase):
 def test_wal_snapshot_and_batches(self):
  with tempfile.TemporaryDirectory() as folder:
   db=sqlite3.connect(folder+'/db')
   db.execute('pragma journal_mode=wal')
   db.executescript(schema)
   db.executemany('insert into activity(app_id,app_name,started,ended) values(?,?,?,?)',[('com.apple.Safari','Safari',i,i+1) for i in range(4100)])
   db.commit()
   db.execute('VACUUM INTO ?', (folder+'/archive',))
   snap=sqlite3.connect(folder+'/archive')
   self.assertEqual(snap.execute('pragma integrity_check').fetchone()[0],'ok')
   cursor=0
   for n in (2000,2000,100):
    batch=snap.execute(query,(cursor,)).fetchall()
    self.assertEqual(len(batch),n)
    self.assertEqual(batch[0][0],cursor+1)
    cursor=batch[-1][0]
   self.assertEqual(cursor,4100)
   snap.close();db.close()
if __name__=='__main__':unittest.main()
