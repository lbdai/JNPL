# -*- coding: utf-8 -*-
"""Fast catalog validation for the sentence-pattern seed snapshot.

These tests need no database and can run on every change (shift-left guard).
"""

import json
import os
import unittest

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SEED_PATH = os.path.join(BACKEND_DIR, "sentence_seed.json")


class SentenceSeedTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with open(SEED_PATH, encoding="utf-8") as f:
            cls.data = json.load(f)
        cls.levels = cls.data["levels"]

    def test_counts_and_structure(self):
        self.assertEqual([lv["id"] for lv in self.levels], ["n5", "n4", "n3", "n2", "n1"])
        self.assertEqual([lv["position"] for lv in self.levels], [1, 2, 3, 4, 5])
        total = 0
        for level in self.levels:
            groups = level["groups"]
            self.assertEqual(len(groups), 10, level["id"])
            self.assertEqual([g["position"] for g in groups], list(range(1, 11)))
            level_items = 0
            for group in groups:
                items = group["items"]
                self.assertEqual(len(items), 4, group["id"])
                self.assertEqual([it["position"] for it in items], [1, 2, 3, 4])
                level_items += len(items)
            self.assertEqual(level_items, 40, level["id"])
            total += level_items
        self.assertEqual(total, 200)

    def test_keys_contiguous_and_unique(self):
        keys = []
        for level in self.levels:
            expected = [f"{level['id']}:{n:02d}" for n in range(1, 41)]
            actual = [it["key"] for g in level["groups"] for it in g["items"]]
            self.assertEqual(actual, expected)
            keys.extend(actual)
        self.assertEqual(len(keys), len(set(keys)))

    def test_required_fields_non_empty(self):
        level_fields = ("label", "name", "jp", "emoji", "exam", "description", "exam_note")
        group_fields = ("id", "title", "emoji", "tip")
        item_fields = (
            "key", "pattern", "meaning", "formation", "usage",
            "example_jp", "example_reading", "example_meaning",
        )
        patterns = []
        for level in self.levels:
            for field in level_fields:
                self.assertTrue(str(level[field]).strip(), (level["id"], field))
            for group in level["groups"]:
                for field in group_fields:
                    self.assertTrue(str(group[field]).strip(), (group["id"], field))
                for item in group["items"]:
                    for field in item_fields:
                        self.assertTrue(str(item[field]).strip(), (item["key"], field))
                    patterns.append(item["pattern"])
        self.assertEqual(len(patterns), len(set(patterns)), "duplicate pattern text")


if __name__ == "__main__":
    unittest.main()
