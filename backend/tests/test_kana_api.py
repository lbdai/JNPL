# -*- coding: utf-8 -*-
"""Integration tests for Kana/Kanji payloads and progress."""

import os
import sys
import unittest
import uuid

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

import app as appmod  # noqa: E402


class KanaApiTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        appmod.init_db()
        cls.client = appmod.app.test_client()

    def setUp(self):
        self.username = "ut_kana_" + uuid.uuid4().hex[:8]
        res = self.client.post(
            "/api/auth/register",
            json={
                "username": self.username,
                "password": "secret12",
                "confirm_password": "secret12",
                "display_name": "Unit Test Kana",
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
                "DELETE FROM kana_progress WHERE user_id = %s",
                "DELETE FROM user_sessions WHERE user_id = %s",
                "DELETE FROM users WHERE id = %s",
            ):
                cur.execute(query, (self.user_id,))
            conn.commit()
        finally:
            cur.close()
            conn.close()

    def test_kana_requires_auth(self):
        self.assertEqual(self.client.get("/api/kana").status_code, 401)
        self.assertEqual(self.client.get("/api/kanji").status_code, 401)
        self.assertEqual(self.client.get("/api/kana/progress").status_code, 401)

    def test_payload_counts(self):
        res = self.client.get("/api/kana", headers=self.headers)
        self.assertEqual(res.status_code, 200)
        kana = res.get_json()
        self.assertEqual(kana["scripts"]["hiragana"]["count"], 71)
        self.assertEqual(kana["scripts"]["katakana"]["count"], 71)

        res = self.client.get("/api/kanji", headers=self.headers)
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.get_json()["count"], 100)

    def test_progress_flow(self):
        cases = [
            ("hiragana:あ", 2),
            ("hiragana:あ", 0),
            ("kanji:日", 2),
            ("katakana:ア", 2),
            ("hiragana:ば", 2),
            ("hiragana:は", 2),
        ]
        for key, expected in cases:
            res = self.client.post(
                "/api/kana/progress",
                json={"key": key, "learned": True},
                headers=self.headers,
            )
            self.assertEqual(res.status_code, 200, key)
            self.assertEqual(res.get_json()["points_awarded"], expected, key)

        res = self.client.post(
            "/api/kana/progress",
            json={"key": "hiragana:nope", "learned": True},
            headers=self.headers,
        )
        self.assertEqual(res.status_code, 404)

        res = self.client.get("/api/kana/progress", headers=self.headers)
        self.assertEqual(
            set(res.get_json()["learned"]),
            {"hiragana:あ", "kanji:日", "katakana:ア", "hiragana:ば", "hiragana:は"},
        )

        res = self.client.get("/api/score", headers=self.headers)
        score = res.get_json()
        kana_category = next(c for c in score["breakdown"] if c["key"] == "kana")
        self.assertEqual(kana_category["points"], 10)
        self.assertEqual(kana_category["count"], 5)


if __name__ == "__main__":
    unittest.main()
