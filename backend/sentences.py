# -*- coding: utf-8 -*-
"""Database helpers for the sentence-pattern (grammar) curriculum N5–N1.

The curriculum content lives in the ``sentence_levels``, ``sentence_groups``
and ``sentence_patterns`` tables so it can be maintained directly in the
database. Learner progress stays in ``sentence_progress`` keyed by the stable
``item_key`` (for example ``n5:01``).
"""


def _rows_as_dicts(cursor):
    columns = [col[0] for col in cursor.description]
    return [dict(zip(columns, row)) for row in cursor.fetchall()]


def get_sentence_item(cur, key):
    """Return one sentence pattern by its stable key, or ``None``."""
    cur.execute(
        """
        SELECT item_key, level_id, pattern, meaning, formation, usage_note,
               example_jp, example_reading, example_meaning
        FROM sentence_patterns
        WHERE item_key = %s
        """,
        (key,),
    )
    row = cur.fetchone()
    if not row:
        return None
    columns = [col[0] for col in cur.description]
    data = dict(zip(columns, row))
    return {
        "key": data["item_key"],
        "level": data["level_id"],
        "pattern": data["pattern"],
        "meaning": data["meaning"],
        "formation": data["formation"],
        "usage": data["usage_note"],
        "example_jp": data["example_jp"],
        "example_reading": data["example_reading"],
        "example_meaning": data["example_meaning"],
    }


def sentence_payload(cur):
    """Build the public payload for the sentence-pattern study page from DB."""
    cur.execute(
        """
        SELECT id, label, name, jp, emoji, exam, description, exam_note
        FROM sentence_levels
        ORDER BY position, id
        """
    )
    levels = _rows_as_dicts(cur)
    by_level = {}
    for level in levels:
        level["groups"] = []
        by_level[level["id"]] = level

    cur.execute(
        """
        SELECT g.id, g.level_id, g.title, g.emoji, g.tip
        FROM sentence_groups g
        JOIN sentence_levels l ON l.id = g.level_id
        ORDER BY l.position, l.id, g.position, g.id
        """
    )
    by_group = {}
    for row in _rows_as_dicts(cur):
        level = by_level.get(row["level_id"])
        if not level:
            continue
        group = {
            "id": row["id"],
            "title": row["title"],
            "emoji": row["emoji"],
            "tip": row["tip"],
            "items": [],
        }
        level["groups"].append(group)
        by_group[row["id"]] = group

    cur.execute(
        """
        SELECT p.item_key, p.level_id, p.group_id, p.pattern, p.meaning,
               p.formation, p.usage_note, p.example_jp, p.example_reading,
               p.example_meaning
        FROM sentence_patterns p
        JOIN sentence_levels l ON l.id = p.level_id
        JOIN sentence_groups g ON g.id = p.group_id AND g.level_id = p.level_id
        ORDER BY l.position, l.id, g.position, g.id, p.position, p.item_key
        """
    )
    for row in _rows_as_dicts(cur):
        level = by_level.get(row["level_id"])
        group = by_group.get(row["group_id"])
        if not level or not group:
            continue
        group["items"].append(
            {
                "key": row["item_key"],
                "level": row["level_id"],
                "level_label": level["label"],
                "group": group["title"],
                "group_emoji": group["emoji"],
                "pattern": row["pattern"],
                "meaning": row["meaning"],
                "formation": row["formation"],
                "usage": row["usage_note"],
                "example_jp": row["example_jp"],
                "example_reading": row["example_reading"],
                "example_meaning": row["example_meaning"],
            }
        )

    counts = {}
    for level in levels:
        count = sum(len(group["items"]) for group in level["groups"])
        level["count"] = count
        counts[level["id"]] = count
    return {
        "levels": levels,
        "counts": counts,
        "total": sum(counts.values()),
    }
