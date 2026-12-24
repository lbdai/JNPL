# -*- coding: utf-8 -*-
"""Unified learner scoring (points / experience) for JPNL.

Points are stored in an append-only ledger (table ``score_events``). Every
award is computed on the server so the browser cannot simply claim points.
One-time awards use a ``ref`` key (unique per user + kind) so repeating an
action never grants the same bonus twice.
"""

from datetime import date, timedelta

TOTAL_WORDS = 750

# ---------------------------------------------------------------- rules -----
VOCAB_POINTS = 2
KANA_POINTS = 2
SENTENCE_POINTS = 2
QUIZ_POINTS_PER_CORRECT = 10
QUIZ_PERFECT_BONUS = 20
QUIZ_FIRST_BONUS = 20
BOSS_POINTS_PER_CORRECT = 10
BOSS_WIN_BONUS = 60
BOSS_FIRST_WIN_BONUS = 50
BOSS_THREE_STAR_BONUS = 30
GAME_DAILY_CAP = 300
ROLEPLAY_BASE = 20
ROLEPLAY_FIRST_CLEAR_BONUS = 30

CATEGORIES = [
    {"key": "vocab", "label": "Học từ vựng", "emoji": "🖼️", "unit": "từ đã nhớ"},
    {"key": "kana", "label": "Học Kana & Kanji", "emoji": "🔤", "unit": "chữ đã nhớ"},
    {"key": "sentence", "label": "Học cấu trúc câu", "emoji": "🧩", "unit": "mẫu câu đã nhớ"},
    {"key": "quiz", "label": "Bài kiểm tra", "emoji": "📝", "unit": "bài đã làm"},
    {"key": "boss", "label": "Đấu Boss", "emoji": "⚔️", "unit": "trận đã đấu"},
    {"key": "game", "label": "Trò chơi từ vựng", "emoji": "🎮", "unit": "ván đã chơi"},
    {"key": "roleplay", "label": "Nhập vai", "emoji": "🎭", "unit": "lượt hoàn thành"},
]

RULES = [
    {
        "kind": "vocab",
        "emoji": "🖼️",
        "title": "Học từ vựng",
        "items": [
            f"+{VOCAB_POINTS} điểm kinh nghiệm cho mỗi từ bé đánh dấu “Đã nhớ” lần đầu "
            f"(tối đa {30 * VOCAB_POINTS} điểm/ngày).",
            "Bỏ đánh dấu hoặc học lại từ cũ không bị trừ điểm và không cộng thêm điểm.",
        ],
    },
    {
        "kind": "kana",
        "emoji": "🔤",
        "title": "Học Kana & Kanji",
        "items": [
            f"+{KANA_POINTS} điểm kinh nghiệm cho mỗi chữ Hiragana, Katakana hoặc Kanji "
            "bé đánh dấu “Đã nhớ” lần đầu.",
            "Bỏ đánh dấu hoặc học lại chữ cũ không bị trừ điểm và không cộng thêm điểm.",
        ],
    },
    {
        "kind": "sentence",
        "emoji": "🧩",
        "title": "Học cấu trúc câu",
        "items": [
            f"+{SENTENCE_POINTS} điểm kinh nghiệm cho mỗi mẫu câu N5–N1 "
            "bé đánh dấu “Đã nhớ” lần đầu.",
            "Bỏ đánh dấu hoặc học lại mẫu câu cũ không bị trừ điểm và không cộng thêm điểm.",
        ],
    },
    {
        "kind": "quiz",
        "emoji": "📝",
        "title": "Bài kiểm tra",
        "items": [
            f"+{QUIZ_POINTS_PER_CORRECT} điểm cho mỗi câu trả lời đúng.",
            f"+{QUIZ_PERFECT_BONUS} điểm thưởng khi đúng tất cả các câu.",
            f"+{QUIZ_FIRST_BONUS} điểm cho lần đầu hoàn thành bài kiểm tra của mỗi ngày.",
        ],
    },
    {
        "kind": "boss",
        "emoji": "⚔️",
        "title": "Đấu Boss",
        "items": [
            f"+{BOSS_POINTS_PER_CORRECT} điểm cho mỗi câu trả lời đúng.",
            f"+{BOSS_WIN_BONUS} điểm khi hạ gục Boss.",
            f"+{BOSS_THREE_STAR_BONUS} điểm khi thắng mà không trả lời sai câu nào.",
            f"+{BOSS_FIRST_WIN_BONUS} điểm cho lần đầu hạ gục mỗi Boss.",
        ],
    },
    {
        "kind": "game",
        "emoji": "🎮",
        "title": "Trò chơi từ vựng",
        "items": [
            "Chọn nghĩa nhanh / Nghe & chọn: +10 điểm cho mỗi câu đúng ngay lần đầu, "
            "thưởng thêm +20 điểm nếu đạt 3 sao (hoặc +10 điểm nếu đạt 2 sao).",
            "Lật thẻ: +20 điểm khi hoàn thành ván, +5 điểm cho mỗi cặp từ, "
            "thưởng thêm +20 điểm nếu đạt 3 sao.",
            f"Điểm trò chơi mỗi ngày tối đa {GAME_DAILY_CAP} điểm.",
        ],
    },
    {
        "kind": "roleplay",
        "emoji": "🎭",
        "title": "Nhập vai",
        "items": [
            f"+{ROLEPLAY_BASE} điểm khi hoàn thành một kịch bản, cộng thêm 30 điểm cho 3 sao, "
            "20 điểm cho 2 sao, 10 điểm cho 1 sao.",
            f"+{ROLEPLAY_FIRST_CLEAR_BONUS} điểm cho lần đầu hoàn thành mỗi kịch bản.",
        ],
    },
]

# ---------------------------------------------------------------- levels ----
LEVELS = [
    {"number": 1, "name": "Mầm non Nhật ngữ", "emoji": "🌱", "min_points": 0},
    {"number": 2, "name": "Học trò chăm ngoan", "emoji": "🐣", "min_points": 100},
    {"number": 3, "name": "Bé hiếu học", "emoji": "📖", "min_points": 300},
    {"number": 4, "name": "Chiến binh Kana", "emoji": "⚔️", "min_points": 600},
    {"number": 5, "name": "Nhà thám hiểm N5", "emoji": "🧭", "min_points": 1000},
    {"number": 6, "name": "Bậc thầy từ vựng", "emoji": "🎓", "min_points": 1500},
    {"number": 7, "name": "Huyền thoại N5", "emoji": "👑", "min_points": 2200},
    {"number": 8, "name": "Thần đồng Nhật ngữ", "emoji": "🌟", "min_points": 3000},
]


def level_progress(total_points):
    """Return the level description + progress toward the next level."""
    total = max(0, int(total_points or 0))
    current = LEVELS[0]
    for lv in LEVELS:
        if total >= lv["min_points"]:
            current = lv
    idx = LEVELS.index(current)
    nxt = LEVELS[idx + 1] if idx + 1 < len(LEVELS) else None
    if nxt:
        span = nxt["min_points"] - current["min_points"]
        gained = total - current["min_points"]
        progress = max(0, min(100, round(gained * 100 / span)))
        to_next = max(0, nxt["min_points"] - total)
        next_level = {
            "number": nxt["number"],
            "name": nxt["name"],
            "emoji": nxt["emoji"],
            "min_points": nxt["min_points"],
        }
    else:
        progress = 100
        to_next = 0
        next_level = None
    return {
        "number": current["number"],
        "name": current["name"],
        "emoji": current["emoji"],
        "min_points": current["min_points"],
        "next_points": nxt["min_points"] if nxt else None,
        "next_level": next_level,
        "progress": progress,
        "to_next": to_next,
        "is_max": nxt is None,
    }


# --------------------------------------------------------------- stars ------
def boss_stars(won, mistakes):
    """3/2/1/0 stars for a boss battle. Unknown mistakes -> 1 star when won."""
    if not won:
        return 0
    if mistakes is None:
        return 1
    mistakes = max(0, int(mistakes))
    return 3 if mistakes == 0 else 2 if mistakes <= 1 else 1


def roleplay_stars(mistakes):
    mistakes = max(0, int(mistakes or 0))
    return 3 if mistakes == 0 else 2 if mistakes <= 2 else 1


def quiz_game_stars(first_try, total):
    if total <= 0:
        return 1
    if first_try >= total:
        return 3
    if first_try >= total * 0.7:
        return 2
    return 1


def memory_stars(moves, pairs):
    if moves <= pairs + 2:
        return 3
    if moves <= pairs + 5:
        return 2
    return 1


# --------------------------------------------------------------- ledger -----
def award(conn, cur, user_id, kind, points, label, ref=None, meta=None):
    """Record a points event. Returns the points actually granted (0 if duplicate)."""
    points = int(points)
    if points <= 0:
        return 0
    cur.execute(
        "INSERT IGNORE INTO score_events (user_id, kind, ref, points, label, meta) "
        "VALUES (%s, %s, %s, %s, %s, %s)",
        (user_id, kind, ref, points, str(label)[:200], str(meta)[:255] if meta is not None else None),
    )
    inserted = cur.rowcount > 0
    conn.commit()
    return points if inserted else 0


def total_points(cur, user_id):
    cur.execute("SELECT COALESCE(SUM(points), 0) FROM score_events WHERE user_id = %s", (user_id,))
    return int(cur.fetchone()[0])


def game_points_today(cur, user_id):
    cur.execute(
        "SELECT COALESCE(SUM(points), 0) FROM score_events "
        "WHERE user_id = %s AND kind = 'game' AND DATE(created_at) = CURDATE()",
        (user_id,),
    )
    return int(cur.fetchone()[0])


# --------------------------------------------------------------- badges -----
def build_badges(counts):
    defs = [
        ("first_step", "👣", "Bước đầu tiên", "Nhận điểm kinh nghiệm đầu tiên cùng JPNL.",
         counts["total_points"] > 0),
        ("word_50", "🖼️", "Nhà sưu tầm từ", "Đã nhớ 50 từ vựng.",
         counts["learned_words"] >= 50),
        ("word_300", "📚", "Bậc thầy từ vựng", "Đã nhớ 300 từ vựng.",
         counts["learned_words"] >= 300),
        ("kana_hiragana", "🔤", "Bảng chữ Hiragana", "Học thuộc cả 46 chữ Hiragana.",
         counts["hiragana_learned"] >= 46),
        ("kana_katakana", "🔡", "Bảng chữ Katakana", "Học thuộc cả 46 chữ Katakana.",
         counts["katakana_learned"] >= 46),
        ("kanji_50", "🈶", "Nhà Hán tự nhí", "Đã nhớ 50 chữ Kanji N5.",
         counts["kanji_learned"] >= 50),
        ("sentence_25", "🧩", "Thợ ghép câu", "Đã nhớ 25 mẫu câu N5–N1.",
         counts.get("sentence_learned", 0) >= 25),
        ("sentence_100", "🏯", "Kiến trúc sư câu", "Đã nhớ 100 mẫu câu N5–N1.",
         counts.get("sentence_learned", 0) >= 100),
        ("sentence_200", "🏛️", "Bậc thầy cấu trúc câu", "Đã nhớ toàn bộ 200 mẫu câu N5–N1.",
         counts.get("sentence_learned", 0) >= 200),
        ("quiz_first", "✏️", "Thí sinh nhí", "Hoàn thành bài kiểm tra đầu tiên.",
         counts["quiz_days"] >= 1),
        ("quiz_perfect", "💯", "Điểm tuyệt đối", "Đúng hết tất cả câu trong một bài kiểm tra.",
         counts["quiz_perfect"] >= 1),
        ("boss_first", "⚔️", "Thợ săn Boss", "Hạ gục Boss đầu tiên.",
         counts["bosses_beaten"] >= 1),
        ("boss_all", "👑", "Vua đấu Boss", "Hạ gục cả 5 Boss của lộ trình N5.",
         counts["bosses_beaten"] >= 5),
        ("game_5", "🎮", "Siêu sao trò chơi", "Hoàn thành 5 ván trò chơi từ vựng.",
         counts["game_rounds"] >= 5),
        ("rp_first", "🎭", "Diễn viên nhí", "Hoàn thành một kịch bản nhập vai.",
         counts["roleplay_completed"] >= 1),
        ("rp_all", "🏆", "Bạn của muôn loài", "Hoàn thành cả 7 kịch bản nhập vai.",
         counts["roleplay_first"] >= 7),
        ("streak_3", "🔥", "Chuỗi 3 ngày", "Học liên tục 3 ngày.",
         counts["streak_best"] >= 3),
        ("streak_7", "🌟", "Siêu chăm 7 ngày", "Học liên tục 7 ngày.",
         counts["streak_best"] >= 7),
    ]
    return [
        {"id": bid, "emoji": emoji, "name": name, "desc": desc, "earned": bool(earned)}
        for bid, emoji, name, desc, earned in defs
    ]


# --------------------------------------------------------------- summary ----
def _streaks(cur, user_id):
    cur.execute(
        "SELECT DISTINCT DATE(created_at) FROM score_events WHERE user_id = %s ORDER BY 1",
        (user_id,),
    )
    dates = [row[0] for row in cur.fetchall()]
    if not dates:
        return 0, 0, 0
    best = run = 1
    for i in range(1, len(dates)):
        if dates[i] - dates[i - 1] == timedelta(days=1):
            run += 1
        elif dates[i] != dates[i - 1]:
            run = 1
        best = max(best, run)
    today = date.today()
    current = 0
    if dates[-1] in (today, today - timedelta(days=1)):
        current = 1
        for i in range(len(dates) - 1, 0, -1):
            if dates[i] - dates[i - 1] == timedelta(days=1):
                current += 1
            else:
                break
    return current, best, len(dates)


def score_summary(conn, user_id):
    """Full score / experience dashboard for one learner."""
    cur = conn.cursor()
    try:
        cur.execute(
            "SELECT kind, COALESCE(SUM(points), 0), COUNT(*) FROM score_events "
            "WHERE user_id = %s GROUP BY kind",
            (user_id,),
        )
        agg = {row[0]: (int(row[1]), int(row[2])) for row in cur.fetchall()}
        total = sum(v[0] for v in agg.values())

        cur.execute(
            "SELECT COUNT(*) FROM progress WHERE user_id = %s AND learned = 1",
            (user_id,),
        )
        learned_words = int(cur.fetchone()[0])

        cur.execute(
            "SELECT COUNT(*), COUNT(DISTINCT day_number), "
            "COALESCE(SUM(CASE WHEN total > 0 AND score >= total THEN 1 ELSE 0 END), 0) "
            "FROM quiz_results WHERE user_id = %s",
            (user_id,),
        )
        quiz_attempts, quiz_days, quiz_perfect = [int(v) for v in cur.fetchone()]

        cur.execute(
            "SELECT COUNT(*), COUNT(DISTINCT CASE WHEN won = 1 THEN boss_number END) "
            "FROM boss_results WHERE user_id = %s",
            (user_id,),
        )
        boss_attempts, bosses_beaten = [int(v) for v in cur.fetchone()]

        cur.execute(
            "SELECT COUNT(*) FROM score_events WHERE user_id = %s AND kind = 'roleplay' AND ref IS NULL",
            (user_id,),
        )
        roleplay_completed = int(cur.fetchone()[0])

        cur.execute(
            "SELECT COUNT(DISTINCT ref) FROM score_events "
            "WHERE user_id = %s AND kind = 'roleplay' AND ref LIKE 'roleplay-first:%%'",
            (user_id,),
        )
        roleplay_first = int(cur.fetchone()[0])

        cur.execute(
            "SELECT item_key FROM kana_progress WHERE user_id = %s AND learned = 1",
            (user_id,),
        )
        kana_learned = {"hiragana": 0, "katakana": 0, "kanji": 0}
        for (item_key,) in cur.fetchall():
            prefix = item_key.split(":", 1)[0]
            if prefix in kana_learned:
                kana_learned[prefix] += 1
        kana_total = sum(kana_learned.values())

        cur.execute(
            "SELECT COUNT(*) FROM sentence_progress WHERE user_id = %s AND learned = 1",
            (user_id,),
        )
        sentence_learned = int(cur.fetchone()[0])

        cur.execute("SELECT COUNT(*) FROM vocab")
        total_words = int(cur.fetchone()[0]) or TOTAL_WORDS

        current, best, active_days = _streaks(cur, user_id)
        game_today = game_points_today(cur, user_id)

        counts = {
            "total_points": total,
            "learned_words": learned_words,
            "total_words": total_words,
            "hiragana_learned": kana_learned["hiragana"],
            "katakana_learned": kana_learned["katakana"],
            "kanji_learned": kana_learned["kanji"],
            "kana_learned": kana_total,
            "sentence_learned": sentence_learned,
            "quiz_attempts": quiz_attempts,
            "quiz_days": quiz_days,
            "quiz_perfect": quiz_perfect,
            "boss_attempts": boss_attempts,
            "bosses_beaten": bosses_beaten,
            "game_rounds": agg.get("game", (0, 0))[1],
            "roleplay_completed": roleplay_completed,
            "roleplay_first": roleplay_first,
            "active_days": active_days,
            "streak_current": current,
            "streak_best": best,
            "game_points_today": game_today,
        }

        kind_counts = {
            "vocab": learned_words,
            "kana": kana_total,
            "sentence": sentence_learned,
            "quiz": quiz_attempts,
            "boss": boss_attempts,
            "game": agg.get("game", (0, 0))[1],
            "roleplay": roleplay_completed,
        }
        breakdown = []
        for cat in CATEGORIES:
            pts = agg.get(cat["key"], (0, 0))[0]
            breakdown.append(
                {
                    **cat,
                    "points": pts,
                    "count": kind_counts.get(cat["key"], 0),
                    "share": round(pts * 100 / total) if total else 0,
                }
            )

        cur.execute(
            "SELECT id, kind, points, label, meta, created_at FROM score_events "
            "WHERE user_id = %s ORDER BY id DESC LIMIT 20",
            (user_id,),
        )
        recent = [
            {
                "id": row[0],
                "kind": row[1],
                "points": int(row[2]),
                "label": row[3],
                "meta": row[4],
                "created_at": row[5].strftime("%Y-%m-%dT%H:%M:%S") if row[5] else None,
            }
            for row in cur.fetchall()
        ]

        return {
            "user_id": user_id,
            "total_points": total,
            "level": level_progress(total),
            "levels": LEVELS,
            "breakdown": breakdown,
            "counts": counts,
            "badges": build_badges(counts),
            "recent": recent,
            "rules": RULES,
            "streak": {"current": current, "best": best, "active_days": active_days},
            "game_daily_cap": GAME_DAILY_CAP,
            "game_points_today": game_today,
        }
    finally:
        cur.close()
