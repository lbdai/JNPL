-- MySQL init script for JPNL N5 Learning App
-- This runs automatically when the MySQL container starts

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NULL,
    display_name VARCHAR(60) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS vocab (
    id INT AUTO_INCREMENT PRIMARY KEY,
    japanese VARCHAR(100) COLLATE utf8mb4_bin NOT NULL,
    reading VARCHAR(100) NOT NULL,
    meaning VARCHAR(200) NOT NULL,
    category VARCHAR(50) DEFAULT 'daily',
    day_number INT NULL,
    UNIQUE KEY uq_vocab_japanese (japanese)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS progress (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    vocab_id INT,
    learned TINYINT(1) DEFAULT 0,
    reviewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (vocab_id) REFERENCES vocab(id) ON DELETE CASCADE,
    UNIQUE (user_id, vocab_id)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS lessons (
    day_number INT PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    pattern VARCHAR(120) NOT NULL,
    explanation TEXT NOT NULL,
    example_jp VARCHAR(200) NOT NULL,
    example_reading VARCHAR(200) NOT NULL,
    example_meaning VARCHAR(200) NOT NULL
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS quiz_results (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL DEFAULT 1,
    day_number INT NOT NULL,
    score INT NOT NULL,
    total INT NOT NULL,
    taken_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    KEY idx_quiz_user_day (user_id, day_number)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS boss_results (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL DEFAULT 1,
    boss_number INT NOT NULL,
    score INT NOT NULL,
    total INT NOT NULL,
    won TINYINT(1) NOT NULL DEFAULT 0,
    taken_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    KEY idx_boss_user_boss (user_id, boss_number)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    token VARCHAR(128) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NOT NULL,
    UNIQUE KEY uq_session_token (token),
    KEY idx_session_user (user_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Points / experience ledger: one row per award (see backend/scoring.py).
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
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Per-learner progress for Hiragana, Katakana and Kanji study.
CREATE TABLE IF NOT EXISTS kana_progress (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    item_key VARCHAR(32) COLLATE utf8mb4_bin NOT NULL,
    learned TINYINT(1) NOT NULL DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_kana_user_item (user_id, item_key),
    KEY idx_kana_user (user_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Per-learner progress for the sentence-pattern (grammar) N5-N1 course.
CREATE TABLE IF NOT EXISTS sentence_progress (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    item_key VARCHAR(32) COLLATE utf8mb4_bin NOT NULL,
    learned TINYINT(1) NOT NULL DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_sentence_user_item (user_id, item_key),
    KEY idx_sentence_user (user_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sentence-pattern (grammar) curriculum stored in DB for direct management.
CREATE TABLE IF NOT EXISTS sentence_levels (
    id VARCHAR(10) PRIMARY KEY,
    label VARCHAR(20) NOT NULL,
    name VARCHAR(100) NOT NULL,
    jp VARCHAR(100) NOT NULL,
    emoji VARCHAR(16) NOT NULL,
    exam VARCHAR(50) NOT NULL,
    description TEXT NOT NULL,
    exam_note TEXT NOT NULL,
    position INT NOT NULL DEFAULT 0,
    KEY idx_sentence_levels_position (position)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sentence_groups (
    id VARCHAR(20) PRIMARY KEY,
    level_id VARCHAR(10) NOT NULL,
    title VARCHAR(150) NOT NULL,
    emoji VARCHAR(16) NOT NULL,
    tip TEXT NOT NULL,
    position INT NOT NULL DEFAULT 0,
    KEY idx_sentence_groups_level (level_id, position),
    CONSTRAINT fk_sentence_groups_level
        FOREIGN KEY (level_id) REFERENCES sentence_levels(id) ON DELETE CASCADE
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sentence_patterns (
    id INT AUTO_INCREMENT PRIMARY KEY,
    item_key VARCHAR(32) COLLATE utf8mb4_bin NOT NULL,
    level_id VARCHAR(10) NOT NULL,
    group_id VARCHAR(20) NOT NULL,
    position INT NOT NULL DEFAULT 0,
    pattern VARCHAR(150) NOT NULL,
    meaning VARCHAR(255) NOT NULL,
    formation VARCHAR(255) NOT NULL,
    usage_note TEXT NOT NULL,
    example_jp VARCHAR(500) NOT NULL,
    example_reading VARCHAR(500) NOT NULL,
    example_meaning VARCHAR(500) NOT NULL,
    UNIQUE KEY uq_sentence_item_key (item_key),
    KEY idx_sentence_patterns_level (level_id, position),
    KEY idx_sentence_patterns_group (group_id, position),
    CONSTRAINT fk_sentence_patterns_level
        FOREIGN KEY (level_id) REFERENCES sentence_levels(id) ON DELETE CASCADE,
    CONSTRAINT fk_sentence_patterns_group
        FOREIGN KEY (group_id) REFERENCES sentence_groups(id) ON DELETE CASCADE
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Curriculum (25 sessions x 30 words + 1 sentence pattern/session) is seeded by
-- the backend on startup (backend/app.py -> seed.py -> curriculum.py + curriculum_n5.py).
