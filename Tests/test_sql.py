"""Test the actual SQL extracted from Swift source using Python SQLite."""
import pathlib
import re
import sqlite3
import tempfile
import unittest

source = (pathlib.Path(__file__).resolve().parents[1] / "Sources" / "ActivityStore.swift").read_text()
schema, query = re.findall(r'"""(.*?)"""', source, flags=re.S)
insert = re.search(r'"(INSERT INTO activity[^"]+)"', source).group(1)


class StorageTests(unittest.TestCase):
    def test_duration_and_relaunch(self):
        with tempfile.TemporaryDirectory() as directory:
            path = pathlib.Path(directory) / "activity.sqlite3"
            with sqlite3.connect(path) as db:
                db.executescript(schema)
                db.executemany(insert, [
                    ("safari", "Safari", 90, 110),
                    ("safari", "Safari", 130, 150),
                    ("brave", "Brave", 150, 180),
                    ("tomorrow", "Other", 210, 225),
                ])
            db.close()
            with sqlite3.connect(path) as reopened:
                result = reopened.execute(query, (100, 200)).fetchall()
                self.assertEqual(result, [("brave", "Brave", 30), ("safari", "Safari", 30)])
                self.assertEqual(reopened.execute(query, (0, 100)).fetchall(), [("safari", "Safari", 10)])
                self.assertEqual(reopened.execute(query, (100, 140)).fetchall(), [("safari", "Safari", 20)])
            reopened.close()

    def test_reject_zero_or_negative_spans(self):
        with sqlite3.connect(":memory:") as db:
            db.executescript(schema)
            for end in (10, 9):
                with self.assertRaises(sqlite3.IntegrityError):
                    db.execute(insert, ("a", "A", 10, end))

    def test_empty_day(self):
        with sqlite3.connect(":memory:") as db:
            db.executescript(schema)
            db.execute(insert, ("a", "A", 10, 20))
            self.assertEqual(db.execute(query, (100, 200)).fetchall(), [])

if __name__ == "__main__":
    unittest.main()
