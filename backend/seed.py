# -*- coding: utf-8 -*-
"""Schema setup + curriculum seeding for the JPNL N5 app.

Run directly to (re)seed the database:

    python backend/seed.py
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import pymysql

from curriculum import DAY_TITLES, LESSONS, VOCAB


def connect():
    return pymysql.connect(
        host=os.getenv("DB_HOST", "localhost"),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", "rootpass"),
        database=os.getenv("DB_NAME", "jpnl"),
        charset="utf8mb4",
    )


def _column_exists(cur, table, column):
    cur.execute(
        """
        SELECT COUNT(*) FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = %s AND COLUMN_NAME = %s
        """,
        (table, column),
    )
    return cur.fetchone()[0] > 0


def _index_exists(cur, table, index_name):
    cur.execute(
        """
        SELECT COUNT(*) FROM information_schema.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = %s AND INDEX_NAME = %s
        """,
        (table, index_name),
    )
    return cur.fetchone()[0] > 0


def ensure_schema(conn):
    """Create every table needed by the app and upgrade older databases."""
    cur = conn.cursor()

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(50) UNIQUE NOT NULL,
            password_hash VARCHAR(255) NULL,
            display_name VARCHAR(60) NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        """
    )

    # Upgrade databases created before accounts existed.
    if not _column_exists(cur, "users", "password_hash"):
        cur.execute("ALTER TABLE users ADD COLUMN password_hash VARCHAR(255) NULL")
    if not _column_exists(cur, "users", "display_name"):
        cur.execute("ALTER TABLE users ADD COLUMN display_name VARCHAR(60) NULL")

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS user_sessions (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            token VARCHAR(128) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            expires_at TIMESTAMP NOT NULL,
            UNIQUE KEY uq_session_token (token),
            KEY idx_session_user (user_id),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS score_events (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            kind VARCHAR(20) NOT NULL,
            ref VARCHAR(64) NULL,
            points INT NOT NULL DEFAULT 0,
            label VARCHAR(200) NOT NULL,
            meta VARCHAR(255) NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            KEY idx_score_user_kind (user_id, kind),
            KEY idx_score_user_time (user_id, created_at),
            UNIQUE KEY uq_score_user_ref (user_id, kind, ref)
        ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        """
    )

    # Per-learner progress for the Hiragana / Katakana / Kanji screen.
    # item_key uses utf8mb4_bin so は/ば and パ/バ stay distinct.
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS kana_progress (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            item_key VARCHAR(32) COLLATE utf8mb4_bin NOT NULL,
            learned TINYINT(1) NOT NULL DEFAULT 0,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY uq_kana_user_item (user_id, item_key),
            KEY idx_kana_user (user_id),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        """
    )

    # Per-learner progress for the sentence-pattern (grammar) N5-N1 screen.
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS sentence_progress (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            item_key VARCHAR(32) COLLATE utf8mb4_bin NOT NULL,
            learned TINYINT(1) NOT NULL DEFAULT 0,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY uq_sentence_user_item (user_id, item_key),
            KEY idx_sentence_user (user_id),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS vocab (
            id INT AUTO_INCREMENT PRIMARY KEY,
            japanese VARCHAR(100) COLLATE utf8mb4_bin NOT NULL,
            reading VARCHAR(100) NOT NULL,
            meaning VARCHAR(200) NOT NULL,
            category VARCHAR(50) DEFAULT 'daily',
            day_number INT NULL,
            UNIQUE KEY uq_vocab_japanese (japanese)
        ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        """
    )

    if not _column_exists(cur, "vocab", "day_number"):
        cur.execute("ALTER TABLE vocab ADD COLUMN day_number INT NULL")

    # Japanese must compare byte-for-byte: utf8mb4_unicode_ci treats
    # し/じ and パ/ば as equal (dakuten is accent-insensitive), which would
    # make distinct words collide on the unique key.
    cur.execute(
        """
        SELECT COLLATION_NAME FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'vocab'
          AND COLUMN_NAME = 'japanese'
        """
    )
    collation = cur.fetchone()[0]
    if collation != "utf8mb4_bin":
        cur.execute(
            "ALTER TABLE vocab MODIFY japanese VARCHAR(100) "
            "CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL"
        )

    if not _index_exists(cur, "vocab", "uq_vocab_japanese"):
        try:
            cur.execute("ALTER TABLE vocab ADD UNIQUE KEY uq_vocab_japanese (japanese)")
        except pymysql.err.MySQLError:
            # Legacy duplicates block the unique key: reset vocab/progress once.
            print("! Duplicate vocab rows found, resetting vocab + progress tables")
            cur.execute("DELETE FROM progress")
            cur.execute("DELETE FROM vocab")
            cur.execute("ALTER TABLE vocab ADD UNIQUE KEY uq_vocab_japanese (japanese)")

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS progress (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT,
            vocab_id INT,
            learned TINYINT(1) DEFAULT 0,
            reviewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (vocab_id) REFERENCES vocab(id) ON DELETE CASCADE,
            UNIQUE (user_id, vocab_id)
        ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS lessons (
            day_number INT PRIMARY KEY,
            title VARCHAR(100) NOT NULL,
            pattern VARCHAR(120) NOT NULL,
            explanation TEXT NOT NULL,
            example_jp VARCHAR(200) NOT NULL,
            example_reading VARCHAR(200) NOT NULL,
            example_meaning VARCHAR(200) NOT NULL
        ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS quiz_results (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL DEFAULT 1,
            day_number INT NOT NULL,
            score INT NOT NULL,
            total INT NOT NULL,
            taken_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            KEY idx_quiz_user_day (user_id, day_number)
        ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS boss_results (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL DEFAULT 1,
            boss_number INT NOT NULL,
            score INT NOT NULL,
            total INT NOT NULL,
            won TINYINT(1) NOT NULL DEFAULT 0,
            taken_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            KEY idx_boss_user_boss (user_id, boss_number)
        ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        """
    )

    conn.commit()
    cur.close()


def seed_lessons(conn):
    """Insert/update the 25 daily grammar lessons."""
    cur = conn.cursor()
    for day in sorted(LESSONS):
        lesson = LESSONS[day]
        cur.execute(
            """
            INSERT INTO lessons
                (day_number, title, pattern, explanation,
                 example_jp, example_reading, example_meaning)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            ON DUPLICATE KEY UPDATE
                title = VALUES(title),
                pattern = VALUES(pattern),
                explanation = VALUES(explanation),
                example_jp = VALUES(example_jp),
                example_reading = VALUES(example_reading),
                example_meaning = VALUES(example_meaning)
            """,
            (
                day,
                DAY_TITLES[day],
                lesson["pattern"],
                lesson["explanation"],
                lesson["example_jp"],
                lesson["example_reading"],
                lesson["example_meaning"],
            ),
        )
    conn.commit()
    cur.close()


def seed_vocab(conn):
    """Insert/update the 25 x 30 curriculum words (keeps existing progress)."""
    cur = conn.cursor()
    inserted = 0
    for day in sorted(VOCAB):
        for japanese, reading, meaning in VOCAB[day]:
            cur.execute(
                """
                INSERT INTO vocab (japanese, reading, meaning, category, day_number)
                VALUES (%s, %s, %s, %s, %s)
                ON DUPLICATE KEY UPDATE
                    reading = VALUES(reading),
                    meaning = VALUES(meaning),
                    category = VALUES(category),
                    day_number = VALUES(day_number)
                """,
                (japanese, reading, meaning, f"day{day}", day),
            )
            inserted += 1

    # Drop legacy demo words that are not part of the curriculum.
    cur.execute(
        "DELETE p FROM progress p JOIN vocab v ON p.vocab_id = v.id WHERE v.day_number IS NULL"
    )
    cur.execute("DELETE FROM vocab WHERE day_number IS NULL")

    conn.commit()
    cur.close()
    return inserted


def seed_curriculum(conn):
    seed_lessons(conn)
    return seed_vocab(conn)


def main():
    conn = connect()
    try:
        ensure_schema(conn)
        count = seed_curriculum(conn)
        cur = conn.cursor()
        cur.execute("SELECT day_number, COUNT(*) FROM vocab GROUP BY day_number ORDER BY day_number")
        print(f"Seeded {count} curriculum words.")
        for day, n in cur.fetchall():
            print(f"  Day {day}: {n} words")
        cur.close()
    finally:
        conn.close()


if __name__ == "__main__":
    main()
