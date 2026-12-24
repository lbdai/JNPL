# -*- coding: utf-8 -*-
"""Integration tests for the DB-backed sentence-pattern API."""

import os
import sys
import unittest
import uuid

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

import app as appmod  # noqa: E402
import seed  # noqa: E402

REQUIRED_ITEM_FIELDS = {
    "key", "level", "pattern", "meaning", "formation", "usage",
    "example_jp", "example_reading", "example_meaning", "learned",
}


class SentenceApiTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        appmod.init_db()
        cls.client = appmod.app.test_client()

    def setUp(self):
        self.username = "ut_sent_" + uuid.uuid4().hex[:8]
        res = self.client.post(
            "/api/auth/register",
            json={
                "username": self.username,
                "password": "secret12",
                "confirm_password": "secret12",
                "display_name": "Unit Test Sentence",
            },
        )
        self.assertEqual(res.status_code, 201, res.get_data(as_text=True))
        self.token = res.get_json()["token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
        self.user_id = self._fetch_user_id()
        self.addCleanup(self._cleanup_user)

    def _fetch_user_id(self):
        conn = appmod.get_db()
        try:
            cur = conn.cursor()
            cur.execute("SELECT id FROM users WHERE username = %s", (self.username,))
            return cur.fetchone()[0]
        finally:
            cur.close()
            conn.close()

    def _cleanup_user(self):
        conn = appmod.get_db()
        try:
            cur = conn.cursor()
            for query in (
                "DELETE FROM score_events WHERE user_id = %s",
                "DELETE FROM sentence_progress WHERE user_id = %s",
                "DELETE FROM user_sessions WHERE user_id = %s",
                "DELETE FROM users WHERE id = %s",
            ):
                cur.execute(query, (self.user_id,))
            conn.commit()
        finally:
            cur.close()
            conn.close()

    def test_sentences_requires_auth(self):
        self.assertEqual(self.client.get("/api/sentences").status_code, 401)
        self.assertEqual(self.client.get("/api/sentences/progress").status_code, 401)
        self.assertEqual(
            self.client.post("/api/sentences/progress", json={"key": "n5:01"}).status_code,
            401,
        )

    def test_catalog_shape_from_database(self):
        res = self.client.get("/api/sentences", headers=self.headers)
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(
            data["counts"], {"n5": 40, "n4": 40, "n3": 40, "n2": 40, "n1": 40}
        )
        self.assertEqual(data["total"], 200)
        self.assertEqual([lv["id"] for lv in data["levels"]], ["n5", "n4", "n3", "n2", "n1"])
        seen = set()
        for level in data["levels"]:
            self.assertEqual(level["learned"], 0)
            self.assertEqual(len(level["groups"]), 10)
            self.assertEqual(sum(len(g["items"]) for g in level["groups"]), 40)
            for group in level["groups"]:
                self.assertTrue(group["title"])
                self.assertTrue(group["tip"])
                for item in group["items"]:
                    self.assertFalse(REQUIRED_ITEM_FIELDS - set(item))
                    self.assertNotIn(item["key"], seen)
                    seen.add(item["key"])
                    self.assertEqual(item["level"], level["id"])
                    self.assertIs(item["learned"], False)
        self.assertEqual(len(seen), 200)
        self.assertEqual(data["learned"], [])

    def test_progress_scoring_and_badges(self):
        res = self.client.post(
            "/api/sentences/progress",
            json={"key": "n5:01", "learned": True},
            headers=self.headers,
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.get_json()["points_awarded"], 2)
        self.assertEqual(res.get_json()["total_points"], 2)

        # Duplicate learn -> no extra points.
        res = self.client.post(
            "/api/sentences/progress",
            json={"key": "n5:01", "learned": True},
            headers=self.headers,
        )
        self.assertEqual(res.get_json()["points_awarded"], 0)

        # Unlearn / re-learn -> no negative and no extra points.
        res = self.client.post(
            "/api/sentences/progress",
            json={"key": "n5:01", "learned": False},
            headers=self.headers,
        )
        self.assertEqual(res.status_code, 200)
        self.assertIs(res.get_json()["learned"], False)
        self.assertEqual(res.get_json()["total_points"], 2)
        res = self.client.post(
            "/api/sentences/progress",
            json={"key": "n5:01", "learned": True},
            headers=self.headers,
        )
        self.assertEqual(res.get_json()["points_awarded"], 0)

        # Learn one item per level (all first-time keys).
        for key in ("n4:01", "n3:05", "n2:10", "n1:40"):
            res = self.client.post(
                "/api/sentences/progress",
                json={"key": key, "learned": True},
                headers=self.headers,
            )
            self.assertEqual(res.status_code, 200, key)
            self.assertEqual(res.get_json()["points_awarded"], 2, key)

        for bad in ("", "n5:99", "n6:01", "n5:1", "n5:01中"):
            res = self.client.post(
                "/api/sentences/progress",
                json={"key": bad, "learned": True},
                headers=self.headers,
            )
            self.assertEqual(res.status_code, 404, bad)

        res = self.client.get("/api/sentences/progress", headers=self.headers)
        self.assertEqual(res.status_code, 200)
        self.assertEqual(
            res.get_json()["learned"],
            sorted(["n5:01", "n4:01", "n3:05", "n2:10", "n1:40"]),
        )

        res = self.client.get("/api/sentences", headers=self.headers)
        learned_by_level = {lv["id"]: lv["learned"] for lv in res.get_json()["levels"]}
        self.assertEqual(learned_by_level, {"n5": 1, "n4": 1, "n3": 1, "n2": 1, "n1": 1})

        res = self.client.get("/api/score", headers=self.headers)
        self.assertEqual(res.status_code, 200)
        score = res.get_json()
        self.assertEqual(score["total_points"], 10)
        self.assertEqual(score["counts"]["sentence_learned"], 5)
        category = next(c for c in score["breakdown"] if c["key"] == "sentence")
        self.assertEqual(category["label"], "Học cấu trúc câu")
        self.assertEqual(category["points"], 10)
        self.assertEqual(category["count"], 5)
        self.assertTrue(any(rule["kind"] == "sentence" for rule in score["rules"]))
        badges = {b["id"]: b["earned"] for b in score["badges"]}
        self.assertIs(badges["sentence_25"], False)
        self.assertIs(badges["sentence_100"], False)
        self.assertIs(badges["sentence_200"], False)

    def test_database_is_source_of_truth(self):
        test_key = "n5:t" + uuid.uuid4().hex[:6]
        conn = appmod.get_db()
        try:
            cur = conn.cursor()
            cur.execute(
                """
                INSERT INTO sentence_patterns
                    (item_key, level_id, group_id, position, pattern, meaning,
                     formation, usage_note, example_jp, example_reading, example_meaning)
                VALUES (%s, 'n5', 'n5-g1', 99, '〜テスト', 'Nghĩa test DB',
                        'N + テスト', 'Chỉ dùng cho kiểm thử.', 'テストです。',
                        'Tesuto desu.', 'Đây là bài kiểm thử.')
                """,
                (test_key,),
            )
            conn.commit()
        finally:
            cur.close()
            conn.close()

        def cleanup_test_row():
            conn2 = appmod.get_db()
            try:
                cur2 = conn2.cursor()
                cur2.execute("DELETE FROM score_events WHERE ref = %s", (f"sentence:{test_key}",))
                cur2.execute("DELETE FROM sentence_progress WHERE item_key = %s", (test_key,))
                cur2.execute("DELETE FROM sentence_patterns WHERE item_key = %s", (test_key,))
                conn2.commit()
            finally:
                cur2.close()
                conn2.close()

        self.addCleanup(cleanup_test_row)

        res = self.client.get("/api/sentences", headers=self.headers)
        data = res.get_json()
        self.assertEqual(data["total"], 201)
        keys = [it["key"] for lv in data["levels"] for g in lv["groups"] for it in g["items"]]
        self.assertIn(test_key, keys)

        res = self.client.post(
            "/api/sentences/progress",
            json={"key": test_key, "learned": True},
            headers=self.headers,
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.get_json()["points_awarded"], 2)

        # Seeding must not overwrite/delete rows once the catalog is populated.
        conn = appmod.get_db()
        try:
            self.assertEqual(seed.seed_sentences(conn), 0)
        finally:
            conn.close()

        res = self.client.get("/api/sentences", headers=self.headers)
        self.assertEqual(res.get_json()["total"], 201)


if __name__ == "__main__":
    unittest.main()
