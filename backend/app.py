import os
import random

import pymysql
from flask import Flask, g, jsonify, request, send_from_directory
from flask_cors import CORS

from auth import (
    AuthError,
    create_session,
    extract_token,
    hash_password,
    user_row_to_dict,
    validate_display_name,
    validate_password,
    validate_username,
    verify_password,
)
from bosses import BOSSES, BOSS_BY_NUMBER, boss_public, required_correct
from kana import KANA_INDEX, KANJI_INDEX, item_kind, kana_payload, kanji_payload
from roleplay import SCENARIOS
from sentences import get_sentence_item, sentence_payload
from scoring import (
    BOSS_FIRST_WIN_BONUS,
    BOSS_POINTS_PER_CORRECT,
    BOSS_THREE_STAR_BONUS,
    BOSS_WIN_BONUS,
    GAME_DAILY_CAP,
    KANA_POINTS,
    QUIZ_FIRST_BONUS,
    QUIZ_PERFECT_BONUS,
    QUIZ_POINTS_PER_CORRECT,
    ROLEPLAY_BASE,
    ROLEPLAY_FIRST_CLEAR_BONUS,
    SENTENCE_POINTS,
    VOCAB_POINTS,
    award,
    boss_stars,
    game_points_today,
    level_progress,
    memory_stars,
    quiz_game_stars,
    roleplay_stars,
    score_summary,
    total_points,
)
from seed import connect as get_db, ensure_schema, seed_lessons, seed_curriculum

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

app = Flask(
    __name__,
    static_folder=os.path.join(BASE_DIR, "..", "frontend", "dist"),
)
CORS(app)


def init_db():
    conn = get_db()
    try:
        ensure_schema(conn)
        # Idempotent upserts: adds new sessions (8–25) to an existing database
        # without touching the learner's progress or quiz history.
        seed_curriculum(conn)
    finally:
        conn.close()


def rows_as_dicts(cursor, rows):
    columns = [col[0] for col in cursor.description]
    return [dict(zip(columns, row)) for row in rows]


# ------------------------------------------------------------ auth helpers --
def lookup_session_user(token):
    """Return the user dict for a valid, unexpired session token (or None)."""
    if not token:
        return None
    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute(
            """
            SELECT u.id, u.username, u.display_name, u.created_at
            FROM user_sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token = %s AND s.expires_at > NOW()
            """,
            (token,),
        )
        return user_row_to_dict(cur.fetchone())
    finally:
        cur.close()
        conn.close()


@app.before_request
def protect_api():
    """Every /api route except /api/auth/* requires a logged-in account."""
    if not request.path.startswith("/api/"):
        return None
    if request.method == "OPTIONS":
        return None
    if request.path.startswith("/api/auth/"):
        return None
    token = extract_token(request)
    user = lookup_session_user(token)
    if not user:
        return jsonify({"error": "Bạn cần đăng nhập để tiếp tục."}), 401
    g.user = user
    g.token = token
    return None


def login_payload(cur, user_id):
    cur.execute(
        "SELECT id, username, display_name, created_at FROM users WHERE id = %s",
        (user_id,),
    )
    user = user_row_to_dict(cur.fetchone())
    token, expires = create_session(cur, user_id)
    return {
        "token": token,
        "expires_at": expires.strftime("%Y-%m-%dT%H:%M:%S"),
        "user": user,
    }


@app.route("/api/auth/register", methods=["POST"])
def auth_register():
    data = request.get_json(silent=True) or {}
    try:
        username = validate_username(data.get("username"))
        password = validate_password(data.get("password"), data.get("confirm_password"))
        display_name = validate_display_name(data.get("display_name"), username)
    except AuthError as err:
        return jsonify({"error": err.message}), err.status

    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute("SELECT id FROM users WHERE username = %s", (username,))
        if cur.fetchone():
            return jsonify({"error": "Tên đăng nhập này đã được dùng. Bé chọn tên khác nhé!"}), 409
        cur.execute("DELETE FROM user_sessions WHERE expires_at < NOW()")
        try:
            cur.execute(
                "INSERT INTO users (username, password_hash, display_name) VALUES (%s, %s, %s)",
                (username, hash_password(password), display_name),
            )
        except pymysql.err.IntegrityError:
            conn.rollback()
            return jsonify({"error": "Tên đăng nhập này đã được dùng. Bé chọn tên khác nhé!"}), 409
        payload = login_payload(cur, cur.lastrowid)
        conn.commit()
        return jsonify(payload), 201
    finally:
        cur.close()
        conn.close()


@app.route("/api/auth/login", methods=["POST"])
def auth_login():
    data = request.get_json(silent=True) or {}
    username = str(data.get("username") or "").strip()
    password = str(data.get("password") or "")
    if not username or not password:
        return jsonify({"error": "Bé nhập đầy đủ tên đăng nhập và mật khẩu nhé!"}), 400

    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute(
            "SELECT id, password_hash FROM users WHERE username = %s",
            (username,),
        )
        row = cur.fetchone()
        if not row or not verify_password(row[1], password):
            return jsonify({"error": "Tên đăng nhập hoặc mật khẩu chưa đúng. Bé thử lại nhé!"}), 401
        cur.execute("DELETE FROM user_sessions WHERE expires_at < NOW()")
        payload = login_payload(cur, row[0])
        conn.commit()
        return jsonify(payload)
    finally:
        cur.close()
        conn.close()


@app.route("/api/auth/me", methods=["GET"])
def auth_me():
    user = lookup_session_user(extract_token(request))
    if not user:
        return jsonify({"error": "Phiên đăng nhập không hợp lệ hoặc đã hết hạn."}), 401
    return jsonify({"user": user})


@app.route("/api/auth/logout", methods=["POST"])
def auth_logout():
    token = extract_token(request)
    if token:
        conn = get_db()
        try:
            cur = conn.cursor()
            cur.execute("DELETE FROM user_sessions WHERE token = %s", (token,))
            conn.commit()
        finally:
            cur.close()
            conn.close()
    return jsonify({"status": "logged_out"})


# ----------------------------------------------------------- kana & kanji ---
@app.route("/api/kana", methods=["GET"])
def get_kana():
    """Hiragana and Katakana charts (46 basic + 25 dakuten characters each)."""
    return jsonify(kana_payload())


@app.route("/api/kanji", methods=["GET"])
def get_kanji():
    """100 beginner kanji grouped into 10 themed sets."""
    return jsonify(kanji_payload())


@app.route("/api/kana/progress", methods=["GET"])
def get_kana_progress():
    user_id = g.user["id"]
    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute(
            "SELECT item_key FROM kana_progress WHERE user_id = %s AND learned = 1 "
            "ORDER BY item_key",
            (user_id,),
        )
        return jsonify({"learned": [row[0] for row in cur.fetchall()]})
    finally:
        cur.close()
        conn.close()


@app.route("/api/kana/progress", methods=["POST"])
def update_kana_progress():
    data = request.get_json(silent=True) or {}
    key = str(data.get("key") or "").strip()
    if not key or key not in KANA_INDEX and key not in KANJI_INDEX:
        return jsonify({"error": "Chữ này không có trong bảng học."}), 404
    learned = bool(data.get("learned", True))
    user_id = g.user["id"]
    kind = item_kind(key)
    if kind == "kanji":
        item = KANJI_INDEX[key]
        label = f"Nhớ Kanji {item['char']} ({item['meaning']})"
    else:
        item = KANA_INDEX[key]
        label = f"Nhớ chữ {item['char']} ({item['romaji']})"

    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO kana_progress (user_id, item_key, learned) "
            "VALUES (%s, %s, %s) "
            "ON DUPLICATE KEY UPDATE learned = VALUES(learned)",
            (user_id, key, 1 if learned else 0),
        )
        conn.commit()
        awarded = 0
        if learned:
            # Hex keeps the ref unique in score_events' accent-insensitive
            # collation (otherwise は and ば would collide and lose points).
            ref = "kana:" + key.encode("utf-8").hex()
            awarded = award(
                conn,
                cur,
                user_id,
                "kana",
                KANA_POINTS,
                label,
                ref=ref,
                meta=f"kind:{kind}",
            )
        total_pts = total_points(cur, user_id)
        return jsonify(
            {
                "status": "updated",
                "key": key,
                "learned": learned,
                "points_awarded": awarded,
                "total_points": total_pts,
                "level": level_progress(total_pts),
            }
        )
    finally:
        cur.close()
        conn.close()


# ------------------------------------------------- sentence patterns (N5-N1) -
@app.route("/api/sentences", methods=["GET"])
def get_sentences():
    """200 sentence patterns grouped by JLPT level N5-N1 (40 per level)."""
    user_id = g.user["id"]
    conn = get_db()
    try:
        cur = conn.cursor()
        payload = sentence_payload(cur)
        cur.execute(
            "SELECT item_key FROM sentence_progress WHERE user_id = %s AND learned = 1 "
            "ORDER BY item_key",
            (user_id,),
        )
        learned = [row[0] for row in cur.fetchall()]
    finally:
        cur.close()
        conn.close()

    learned_set = set(learned)
    for level in payload["levels"]:
        level["learned"] = 0
        for group in level["groups"]:
            group["learned"] = 0
            for item in group["items"]:
                item["learned"] = item["key"] in learned_set
                if item["learned"]:
                    group["learned"] += 1
                    level["learned"] += 1
    payload["learned"] = learned
    return jsonify(payload)


@app.route("/api/sentences/progress", methods=["GET"])
def get_sentence_progress():
    user_id = g.user["id"]
    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute(
            "SELECT item_key FROM sentence_progress WHERE user_id = %s AND learned = 1 "
            "ORDER BY item_key",
            (user_id,),
        )
        return jsonify({"learned": [row[0] for row in cur.fetchall()]})
    finally:
        cur.close()
        conn.close()


@app.route("/api/sentences/progress", methods=["POST"])
def update_sentence_progress():
    data = request.get_json(silent=True) or {}
    key = str(data.get("key") or "").strip()
    learned = bool(data.get("learned", True))
    user_id = g.user["id"]

    conn = get_db()
    try:
        cur = conn.cursor()
        item = get_sentence_item(cur, key)
        if not item:
            return jsonify({"error": "Mẫu câu này không có trong chương trình học."}), 404
        cur.execute(
            "INSERT INTO sentence_progress (user_id, item_key, learned) "
            "VALUES (%s, %s, %s) "
            "ON DUPLICATE KEY UPDATE learned = VALUES(learned)",
            (user_id, key, 1 if learned else 0),
        )
        conn.commit()
        awarded = 0
        if learned:
            awarded = award(
                conn,
                cur,
                user_id,
                "sentence",
                SENTENCE_POINTS,
                f"Nhớ mẫu câu {item['pattern']} ({item['meaning']})",
                ref=f"sentence:{key}",
                meta=f"level:{item['level']}",
            )
        total_pts = total_points(cur, user_id)
        return jsonify(
            {
                "status": "updated",
                "key": key,
                "learned": learned,
                "points_awarded": awarded,
                "total_points": total_pts,
                "level": level_progress(total_pts),
            }
        )
    finally:
        cur.close()
        conn.close()


# ---------------------------------------------------------------- roadmap ---
@app.route("/api/days", methods=["GET"])
def get_days():
    user_id = g.user["id"]
    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute(
            """
            SELECT l.day_number, l.title, l.pattern, COUNT(v.id) AS vocab_count
            FROM lessons l
            LEFT JOIN vocab v ON v.day_number = l.day_number
            GROUP BY l.day_number, l.title, l.pattern
            ORDER BY l.day_number
            """
        )
        days = [
            {
                "day_number": row[0],
                "title": row[1],
                "pattern": row[2],
                "vocab_count": row[3],
            }
            for row in cur.fetchall()
        ]

        cur.execute(
            """
            SELECT day_number, MAX(score), MAX(total), COUNT(*)
            FROM quiz_results
            WHERE user_id = %s
            GROUP BY day_number
            """,
            (user_id,),
        )
        stats = {
            row[0]: {"best_score": row[1], "best_total": row[2], "attempts": row[3]}
            for row in cur.fetchall()
        }
        for day in days:
            stat = stats.get(day["day_number"], {})
            day["best_score"] = stat.get("best_score")
            day["best_total"] = stat.get("best_total")
            day["attempts"] = stat.get("attempts", 0)
        return jsonify({"days": days})
    finally:
        cur.close()
        conn.close()


@app.route("/api/days/<int:day_number>", methods=["GET"])
def get_day(day_number):
    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute(
            """
            SELECT day_number, title, pattern, explanation,
                   example_jp, example_reading, example_meaning
            FROM lessons WHERE day_number = %s
            """,
            (day_number,),
        )
        row = cur.fetchone()
        if not row:
            return jsonify({"error": "Day not found"}), 404

        lesson = {
            "day_number": row[0],
            "title": row[1],
            "pattern": row[2],
            "explanation": row[3],
            "example_jp": row[4],
            "example_reading": row[5],
            "example_meaning": row[6],
        }

        cur.execute(
            """
            SELECT id, japanese, reading, meaning, category
            FROM vocab WHERE day_number = %s ORDER BY id
            """,
            (day_number,),
        )
        lesson["vocab"] = rows_as_dicts(cur, cur.fetchall())
        return jsonify(lesson)
    finally:
        cur.close()
        conn.close()


# ----------------------------------------------------------------- vocab ----
@app.route("/api/vocab", methods=["GET"])
def get_vocab():
    page = max(1, request.args.get("page", 1, type=int))
    per_page = min(1000, max(1, request.args.get("per_page", 10, type=int)))
    day = request.args.get("day", type=int)
    offset = (page - 1) * per_page

    where = ""
    params = []
    if day is not None:
        where = "WHERE day_number = %s"
        params.append(day)

    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute(
            f"SELECT id, japanese, reading, meaning, category, day_number "
            f"FROM vocab {where} ORDER BY day_number, id LIMIT %s OFFSET %s",
            (*params, per_page, offset),
        )
        vocab_list = rows_as_dicts(cur, cur.fetchall())
        cur.execute(f"SELECT COUNT(*) FROM vocab {where}", tuple(params))
        total = cur.fetchone()[0]
        return jsonify({"vocab": vocab_list, "total": total, "page": page})
    finally:
        cur.close()
        conn.close()


# ---------------------------------------------------------------- progress --
@app.route("/api/progress", methods=["GET"])
def get_progress():
    user_id = g.user["id"]
    day = request.args.get("day", type=int)
    conn = get_db()
    try:
        cur = conn.cursor()
        where = ""
        params = [user_id]
        if day is not None:
            where = "WHERE v.day_number = %s"
            params.append(day)
        cur.execute(
            f"""
            SELECT v.id, v.japanese, v.reading, v.meaning, v.category,
                   v.day_number, IFNULL(p.learned, 0) AS learned
            FROM vocab v
            LEFT JOIN progress p ON v.id = p.vocab_id AND p.user_id = %s
            {where}
            ORDER BY v.day_number, v.id
            """,
            tuple(params),
        )
        return jsonify({"progress": rows_as_dicts(cur, cur.fetchall())})
    finally:
        cur.close()
        conn.close()


@app.route("/api/progress", methods=["POST"])
def update_progress():
    data = request.get_json() or {}
    user_id = g.user["id"]
    vocab_id = data.get("vocab_id")
    learned = data.get("learned", True)

    if vocab_id is None:
        return jsonify({"error": "vocab_id is required"}), 400

    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO progress (user_id, vocab_id, learned) VALUES (%s, %s, %s) "
            "ON DUPLICATE KEY UPDATE learned = %s, reviewed_at = CURRENT_TIMESTAMP",
            (user_id, vocab_id, 1 if learned else 0, 1 if learned else 0),
        )
        conn.commit()
        return jsonify({"status": "updated"})
    finally:
        cur.close()
        conn.close()


# ------------------------------------------------------------------- quiz ---
def make_options(correct, pool, rng, count=4):
    """Pick `count` unique options containing the correct answer."""
    options = [correct]
    seen = {correct}
    shuffled = list(pool)
    rng.shuffle(shuffled)
    for item in shuffled:
        if len(options) >= count:
            break
        if item in seen:
            continue
        seen.add(item)
        options.append(item)
    rng.shuffle(options)
    return options, options.index(correct)


def build_quiz(day_number):
    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute(
            """
            SELECT day_number, title, pattern, explanation,
                   example_jp, example_reading, example_meaning
            FROM lessons WHERE day_number = %s
            """,
            (day_number,),
        )
        row = cur.fetchone()
        if not row:
            return None, "Day not found"
        lesson = {
            "day_number": row[0],
            "title": row[1],
            "pattern": row[2],
            "explanation": row[3],
            "example_jp": row[4],
            "example_reading": row[5],
            "example_meaning": row[6],
        }

        cur.execute(
            "SELECT japanese, reading, meaning FROM vocab WHERE day_number = %s",
            (day_number,),
        )
        day_vocab = [
            {"japanese": r[0], "reading": r[1], "meaning": r[2]}
            for r in cur.fetchall()
        ]
        if not day_vocab:
            return None, "No vocabulary for this day"

        cur.execute("SELECT japanese, reading, meaning FROM vocab")
        all_vocab = [
            {"japanese": r[0], "reading": r[1], "meaning": r[2]}
            for r in cur.fetchall()
        ]

        cur.execute("SELECT pattern, example_meaning FROM lessons")
        all_lessons = [{"pattern": r[0], "example_meaning": r[1]} for r in cur.fetchall()]

        rng = random.Random()
        questions = []

        picks = rng.sample(day_vocab, min(8, len(day_vocab)))
        kinds = ["meaning", "reading", "japanese"]
        for i, word in enumerate(picks):
            kind = kinds[i % len(kinds)]
            if kind == "meaning":
                prompt = f"「{word['japanese']}」 có nghĩa là gì?"
                options, answer = make_options(
                    word["meaning"], [v["meaning"] for v in all_vocab], rng
                )
            elif kind == "reading":
                prompt = f"Cách đọc của 「{word['japanese']}」 là gì?"
                options, answer = make_options(
                    word["reading"], [v["reading"] for v in all_vocab], rng
                )
            else:
                prompt = f"Từ tiếng Nhật nào có nghĩa là “{word['meaning']}”?"
                options, answer = make_options(
                    word["japanese"], [v["japanese"] for v in all_vocab], rng
                )

            questions.append(
                {
                    "type": kind,
                    "prompt": prompt,
                    "display": word["japanese"] if kind != "japanese" else "",
                    "options": options,
                    "answer": answer,
                    "answer_text": options[answer],
                    "explanation": (
                        f"{word['japanese']} ({word['reading']}) = {word['meaning']}"
                    ),
                }
            )

        # Grammar question 1: recognize the pattern of the day.
        options, answer = make_options(
            lesson["pattern"], [l["pattern"] for l in all_lessons], rng
        )
        questions.append(
            {
                "type": "grammar_pattern",
                "prompt": f"Mẫu câu của Ngày {day_number} là gì?",
                "display": lesson["example_jp"],
                "options": options,
                "answer": answer,
                "answer_text": options[answer],
                "explanation": lesson["explanation"],
            }
        )

        # Grammar question 2: translate the example sentence.
        options, answer = make_options(
            lesson["example_meaning"],
            [l["example_meaning"] for l in all_lessons],
            rng,
        )
        questions.append(
            {
                "type": "grammar_example",
                "prompt": f"Câu ví dụ 「{lesson['example_jp']}」 có nghĩa là gì?",
                "display": lesson["example_reading"],
                "options": options,
                "answer": answer,
                "answer_text": options[answer],
                "explanation": f"{lesson['example_jp']} — {lesson['example_meaning']}",
            }
        )

        rng.shuffle(questions)
        return {
            "day_number": day_number,
            "title": lesson["title"],
            "questions": questions,
        }, None
    finally:
        cur.close()
        conn.close()


@app.route("/api/quiz/<int:day_number>", methods=["GET"])
def get_quiz(day_number):
    quiz, error = build_quiz(day_number)
    if error:
        return jsonify({"error": error}), 404
    return jsonify(quiz)


@app.route("/api/quiz/submit", methods=["POST"])
def submit_quiz():
    data = request.get_json() or {}
    try:
        day_number = int(data["day_number"])
        score = int(data["score"])
        total = int(data["total"])
    except (KeyError, TypeError, ValueError):
        return jsonify({"error": "day_number, score and total are required"}), 400

    user_id = g.user["id"]
    total = max(1, min(200, total))
    score = max(0, min(score, total))

    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO quiz_results (user_id, day_number, score, total) "
            "VALUES (%s, %s, %s, %s)",
            (user_id, day_number, score, total),
        )
        conn.commit()
        cur.execute(
            "SELECT MAX(score) FROM quiz_results WHERE user_id = %s AND day_number = %s",
            (user_id, day_number),
        )
        best = cur.fetchone()[0]

        # ---- points (computed on the server) ----
        breakdown = {}
        main_points = score * QUIZ_POINTS_PER_CORRECT
        breakdown["Câu đúng"] = main_points
        if score == total:
            breakdown["Thưởng hoàn hảo"] = QUIZ_PERFECT_BONUS
            main_points += QUIZ_PERFECT_BONUS
        awarded = award(
            conn,
            cur,
            user_id,
            "quiz",
            main_points,
            f"Kiểm tra Ngày {day_number}: {score}/{total} câu đúng",
            meta=f"day:{day_number},score:{score}/{total}",
        )
        first = award(
            conn,
            cur,
            user_id,
            "quiz",
            QUIZ_FIRST_BONUS,
            f"Lần đầu hoàn thành bài kiểm tra Ngày {day_number}",
            ref=f"quiz-first:{day_number}",
            meta=f"day:{day_number}",
        )
        if first:
            breakdown["Lần đầu làm bài"] = first
        awarded += first
        total_pts = total_points(cur, user_id)
        return jsonify(
            {
                "status": "saved",
                "best_score": best,
                "total": total,
                "points_awarded": awarded,
                "breakdown": breakdown,
                "total_points": total_pts,
                "level": level_progress(total_pts),
            }
        )
    finally:
        cur.close()
        conn.close()


@app.route("/api/quiz/results", methods=["GET"])
def quiz_results():
    user_id = g.user["id"]
    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute(
            """
            SELECT q.id, q.day_number, l.title, q.score, q.total, q.taken_at
            FROM quiz_results q
            LEFT JOIN lessons l ON l.day_number = q.day_number
            WHERE q.user_id = %s
            ORDER BY q.taken_at DESC, q.id DESC
            LIMIT 30
            """,
            (user_id,),
        )
        return jsonify({"results": rows_as_dicts(cur, cur.fetchall())})
    finally:
        cur.close()
        conn.close()


# ------------------------------------------------------------------ boss ---
def build_boss_payload(boss, rng=None):
    """Boss info + 10 questions drawn from the leg's 5 sessions (2 per day)."""
    rng = rng or random.Random()
    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute(
            "SELECT id, japanese, reading, meaning, day_number FROM vocab "
            "WHERE day_number BETWEEN %s AND %s",
            (boss["days"][0], boss["days"][-1]),
        )
        leg_words = [
            {
                "id": row[0],
                "japanese": row[1],
                "reading": row[2],
                "meaning": row[3],
                "day_number": row[4],
            }
            for row in cur.fetchall()
        ]
        cur.execute("SELECT DISTINCT meaning FROM vocab")
        all_meanings = [row[0] for row in cur.fetchall()]
    finally:
        cur.close()
        conn.close()

    if not leg_words:
        return None, "No vocabulary for this boss"
    if len(all_meanings) < 4:
        return None, "Not enough vocabulary to build the boss battle"

    picked = []
    picked_ids = set()
    for day in boss["days"]:
        day_words = [w for w in leg_words if w["day_number"] == day]
        if not day_words:
            continue
        for word in rng.sample(day_words, min(2, len(day_words))):
            if word["id"] not in picked_ids:
                picked.append(word)
                picked_ids.add(word["id"])
    if len(picked) < 10:
        rest = [w for w in leg_words if w["id"] not in picked_ids]
        rng.shuffle(rest)
        for word in rest[: 10 - len(picked)]:
            picked.append(word)
            picked_ids.add(word["id"])

    questions = []
    for word in picked:
        options, answer = make_options(word["meaning"], all_meanings, rng, count=4)
        questions.append(
            {
                "type": "meaning",
                "prompt": "Nghĩa của từ này là gì?",
                "japanese": word["japanese"],
                "reading": word["reading"],
                "options": options,
                "answer": answer,
                "answer_text": options[answer],
                "explanation": (
                    f"{word['japanese']} ({word['reading']}) = {word['meaning']}"
                ),
            }
        )
    rng.shuffle(questions)
    return {"boss": boss_public(boss), "questions": questions}, None


def boss_stats(conn, user_id, boss_number):
    cur = conn.cursor()
    try:
        cur.execute(
            "SELECT COALESCE(MAX(score), 0), COUNT(*), COALESCE(MAX(won), 0) "
            "FROM boss_results WHERE user_id = %s AND boss_number = %s",
            (user_id, boss_number),
        )
        best_score, attempts, beaten = cur.fetchone()
        return {
            "best_score": int(best_score),
            "attempts": int(attempts),
            "beaten": bool(beaten),
        }
    finally:
        cur.close()


@app.route("/api/bosses", methods=["GET"])
def list_bosses():
    user_id = g.user["id"]
    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute(
            "SELECT boss_number, COALESCE(MAX(score), 0), COUNT(*), "
            "COALESCE(MAX(won), 0) FROM boss_results WHERE user_id = %s "
            "GROUP BY boss_number",
            (user_id,),
        )
        stats = {
            int(row[0]): {
                "best_score": int(row[1]),
                "attempts": int(row[2]),
                "beaten": bool(row[3]),
            }
            for row in cur.fetchall()
        }
    finally:
        cur.close()
        conn.close()

    bosses = []
    for boss in BOSSES:
        item = boss_public(boss)
        item["best"] = stats.get(
            boss["number"], {"best_score": 0, "attempts": 0, "beaten": False}
        )
        bosses.append(item)
    return jsonify({"bosses": bosses})


@app.route("/api/boss/<int:boss_number>", methods=["GET"])
def get_boss(boss_number):
    boss = BOSS_BY_NUMBER.get(boss_number)
    if not boss:
        return jsonify({"error": "Boss not found"}), 404
    payload, error = build_boss_payload(boss)
    if error:
        return jsonify({"error": error}), 404
    user_id = g.user["id"]
    conn = get_db()
    try:
        payload["best"] = boss_stats(conn, user_id, boss_number)
    finally:
        conn.close()
    return jsonify(payload)


@app.route("/api/boss/submit", methods=["POST"])
def submit_boss():
    data = request.get_json() or {}
    try:
        boss_number = int(data["boss_number"])
        score = int(data["score"])
        total = int(data["total"])
    except (KeyError, TypeError, ValueError):
        return jsonify({"error": "boss_number, score and total are required"}), 400

    boss = BOSS_BY_NUMBER.get(boss_number)
    if not boss:
        return jsonify({"error": "Boss not found"}), 404

    user_id = g.user["id"]
    total = max(1, min(50, total))
    score = max(0, min(score, total))
    won = 1 if score >= required_correct(boss) else 0
    mistakes = data.get("mistakes")
    try:
        mistakes_int = max(0, min(total, int(mistakes))) if mistakes is not None else None
    except (TypeError, ValueError):
        mistakes_int = None
    stars = boss_stars(bool(won), mistakes_int)
    flawless = bool(won) and mistakes_int == 0

    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute(
            "SELECT COALESCE(MAX(score), -1), COALESCE(MAX(won), 0) "
            "FROM boss_results WHERE user_id = %s AND boss_number = %s",
            (user_id, boss_number),
        )
        prev_best, prev_beaten = cur.fetchone()
        cur.execute(
            "INSERT INTO boss_results (user_id, boss_number, score, total, won) "
            "VALUES (%s, %s, %s, %s, %s)",
            (user_id, boss_number, score, total, won),
        )
        conn.commit()
        cur.execute(
            "SELECT COALESCE(MAX(score), 0), COUNT(*), COALESCE(MAX(won), 0) "
            "FROM boss_results WHERE user_id = %s AND boss_number = %s",
            (user_id, boss_number),
        )
        best_score, attempts, beaten = cur.fetchone()

        # ---- points (computed on the server) ----
        breakdown = {}
        main_points = score * BOSS_POINTS_PER_CORRECT
        breakdown["Câu đúng"] = main_points
        if won:
            breakdown["Thắng Boss"] = BOSS_WIN_BONUS
            main_points += BOSS_WIN_BONUS
        if flawless:
            breakdown["3 sao (không sai câu nào)"] = BOSS_THREE_STAR_BONUS
            main_points += BOSS_THREE_STAR_BONUS
        awarded = award(
            conn,
            cur,
            user_id,
            "boss",
            main_points,
            f"Đấu Boss {boss['name']}: {score}/{total} câu" + (" · thắng" if won else ""),
            meta=f"boss:{boss_number},score:{score}/{total},won:{won}",
        )
        first_win_points = 0
        if won:
            first_win_points = award(
                conn,
                cur,
                user_id,
                "boss",
                BOSS_FIRST_WIN_BONUS,
                f"Lần đầu hạ gục {boss['name']}",
                ref=f"boss-first:{boss_number}",
                meta=f"boss:{boss_number}",
            )
        if first_win_points:
            breakdown["Lần đầu hạ gục Boss"] = first_win_points
            awarded += first_win_points
        total_pts = total_points(cur, user_id)

        return jsonify(
            {
                "status": "saved",
                "won": bool(won),
                "best_score": int(best_score),
                "total": total,
                "attempts": int(attempts),
                "beaten": bool(beaten),
                "new_record": int(prev_best) < 0 or score > int(prev_best),
                "first_win": bool(won) and not bool(prev_beaten),
                "stars": stars,
                "points_awarded": awarded,
                "breakdown": breakdown,
                "total_points": total_pts,
                "level": level_progress(total_pts),
            }
        )
    finally:
        cur.close()
        conn.close()


# --------------------------------------------------------------- scoring ----
@app.route("/api/score", methods=["GET"])
def get_score():
    conn = get_db()
    try:
        return jsonify(score_summary(conn, g.user["id"]))
    finally:
        conn.close()


@app.route("/api/score/vocab", methods=["POST"])
def score_vocab():
    data = request.get_json() or {}
    try:
        vocab_id = int(data["vocab_id"])
    except (KeyError, TypeError, ValueError):
        return jsonify({"error": "vocab_id is required"}), 400
    learned = bool(data.get("learned", True))
    user_id = g.user["id"]

    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute(
            "SELECT japanese, meaning, day_number FROM vocab WHERE id = %s",
            (vocab_id,),
        )
        row = cur.fetchone()
        if not row:
            return jsonify({"error": "Vocab not found"}), 404
        cur.execute(
            "INSERT INTO progress (user_id, vocab_id, learned) VALUES (%s, %s, %s) "
            "ON DUPLICATE KEY UPDATE learned = %s, reviewed_at = CURRENT_TIMESTAMP",
            (user_id, vocab_id, 1 if learned else 0, 1 if learned else 0),
        )
        conn.commit()
        awarded = 0
        if learned:
            awarded = award(
                conn,
                cur,
                user_id,
                "vocab",
                VOCAB_POINTS,
                f"Nhớ từ: {row[0]} ({row[1]})",
                ref=f"vocab:{vocab_id}",
                meta=f"day:{row[2]}" if row[2] else None,
            )
        total_pts = total_points(cur, user_id)
        return jsonify(
            {
                "status": "updated",
                "learned": learned,
                "points_awarded": awarded,
                "total_points": total_pts,
                "level": level_progress(total_pts),
            }
        )
    finally:
        cur.close()
        conn.close()


@app.route("/api/score/game", methods=["POST"])
def score_game():
    data = request.get_json() or {}
    user_id = g.user["id"]
    mode = str(data.get("mode") or "").strip().lower()
    if mode not in ("memory", "quick", "listen"):
        return jsonify({"error": "mode must be memory, quick or listen"}), 400

    def _int(key, default=0):
        try:
            return int(data.get(key, default))
        except (TypeError, ValueError):
            return default

    breakdown = {}
    if mode == "memory":
        pairs = _int("pairs", 6)
        if pairs not in (4, 6, 8):
            return jsonify({"error": "pairs must be 4, 6 or 8"}), 400
        moves = max(pairs, _int("moves", pairs))
        seconds = max(0, _int("seconds", 0))
        stars = memory_stars(moves, pairs)
        raw = 20 + pairs * 5
        breakdown["Hoàn thành ván"] = raw
        if stars == 3:
            breakdown["Thưởng 3 sao"] = 20
            raw += 20
        label = f"Lật thẻ: {pairs} cặp · {stars} sao"
        meta = f"mode:memory,pairs:{pairs},moves:{moves},seconds:{seconds}"
    else:
        total = max(1, min(20, _int("total", 10)))
        first_try = max(0, min(total, _int("firstTry", 0)))
        stars = quiz_game_stars(first_try, total)
        raw = first_try * 10
        breakdown["Câu đúng ngay lần đầu"] = raw
        bonus = 20 if stars == 3 else 10 if stars == 2 else 0
        if bonus:
            breakdown["Thưởng sao"] = bonus
            raw += bonus
        mode_name = "Chọn nghĩa nhanh" if mode == "quick" else "Nghe & chọn"
        label = f"{mode_name}: {first_try}/{total} câu đúng ngay"
        meta = f"mode:{mode},total:{total},first_try:{first_try}"

    conn = get_db()
    try:
        cur = conn.cursor()
        played_today = game_points_today(cur, user_id)
        remaining = max(0, GAME_DAILY_CAP - played_today)
        awarded = min(raw, remaining)
        if awarded > 0:
            award(conn, cur, user_id, "game", awarded, label, meta=meta)
        total_pts = total_points(cur, user_id)
        return jsonify(
            {
                "status": "saved" if awarded > 0 else "capped",
                "mode": mode,
                "stars": stars,
                "raw_points": raw,
                "points_awarded": awarded,
                "capped": awarded < raw,
                "breakdown": breakdown,
                "game_points_today": played_today + awarded,
                "game_daily_cap": GAME_DAILY_CAP,
                "total_points": total_pts,
                "level": level_progress(total_pts),
            }
        )
    finally:
        cur.close()
        conn.close()


@app.route("/api/score/roleplay", methods=["POST"])
def score_roleplay():
    data = request.get_json() or {}
    try:
        day_number = int(data["day_number"])
        mistakes = max(0, int(data.get("mistakes", 0)))
    except (KeyError, TypeError, ValueError):
        return jsonify({"error": "day_number is required"}), 400
    scenario = next((s for s in SCENARIOS if s["day_number"] == day_number), None)
    if not scenario:
        return jsonify({"error": "Scenario not found"}), 404

    user_id = g.user["id"]
    stars = roleplay_stars(mistakes)
    base = ROLEPLAY_BASE + stars * 10
    breakdown = {"Hoàn thành kịch bản": ROLEPLAY_BASE, f"{stars} sao": stars * 10}

    conn = get_db()
    try:
        cur = conn.cursor()
        awarded = award(
            conn,
            cur,
            user_id,
            "roleplay",
            base,
            f"Nhập vai “{scenario['title']}”: {stars} sao",
            meta=f"day:{day_number},mistakes:{mistakes}",
        )
        first = award(
            conn,
            cur,
            user_id,
            "roleplay",
            ROLEPLAY_FIRST_CLEAR_BONUS,
            f"Lần đầu hoàn thành nhập vai Ngày {day_number}",
            ref=f"roleplay-first:{day_number}",
            meta=f"day:{day_number}",
        )
        if first:
            breakdown["Lần đầu hoàn thành"] = first
            awarded += first
        total_pts = total_points(cur, user_id)
        return jsonify(
            {
                "status": "saved",
                "stars": stars,
                "first_clear": bool(first),
                "points_awarded": awarded,
                "breakdown": breakdown,
                "total_points": total_pts,
                "level": level_progress(total_pts),
            }
        )
    finally:
        cur.close()
        conn.close()


# --------------------------------------------------------------- role-play --
@app.route("/api/roleplay", methods=["GET"])
def list_roleplay():
    return jsonify(
        {
            "scenarios": [
                {
                    "day_number": s["day_number"],
                    "title": s["title"],
                    "setting": s["setting"],
                    "pattern": s["pattern"],
                    "character": s["character"],
                    "intro": s["intro"],
                    "turns": len(s["turns"]),
                }
                for s in SCENARIOS
            ]
        }
    )


@app.route("/api/roleplay/<int:day_number>", methods=["GET"])
def get_roleplay(day_number):
    scenario = next((s for s in SCENARIOS if s["day_number"] == day_number), None)
    if not scenario:
        return jsonify({"error": "Scenario not found"}), 404

    turns = []
    for turn in scenario["turns"]:
        options = list(turn["options"])
        random.SystemRandom().shuffle(options)
        turns.append(
            {
                "line": turn["line"],
                "question": turn["question"],
                "hint": turn["hint"],
                "options": options,
                "success": turn["success"],
            }
        )
    return jsonify(
        {
            "day_number": scenario["day_number"],
            "title": scenario["title"],
            "setting": scenario["setting"],
            "pattern": scenario["pattern"],
            "character": scenario["character"],
            "intro": scenario["intro"],
            "turns": turns,
        }
    )


# ------------------------------------------------------------ static files --
@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve(path):
    if path.startswith("api/"):
        return jsonify({"error": "not found"}), 404
    if path and os.path.exists(os.path.join(app.static_folder, path)):
        return send_from_directory(app.static_folder, path)
    return send_from_directory(app.static_folder, "index.html")


if __name__ == "__main__":
    init_db()
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", 5000)), debug=False)
