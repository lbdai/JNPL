# -*- coding: utf-8 -*-
"""Kana and Kanji learning data for JPNL.

The app teaches three "alphabets":

* Hiragana – 46 basic characters + 25 dakuten/handakuten characters.
* Katakana – the same 71 characters in the katakana script.
* Kanji    – 100 beginner (JLPT N5) characters grouped into 10 themed sets.

Every item has a stable ``key`` (``hiragana:あ``, ``kanji:日``) which is used to
store per-learner progress in the ``kana_progress`` table.
"""

SCRIPT_LABELS = {
    "hiragana": "Hiragana",
    "katakana": "Katakana",
}

# --------------------------------------------------------------- kana data --
_HIRAGANA_SEION = [
    ("あ行", [("あ", "a"), ("い", "i"), ("う", "u"), ("え", "e"), ("お", "o")]),
    ("か行", [("か", "ka"), ("き", "ki"), ("く", "ku"), ("け", "ke"), ("こ", "ko")]),
    ("さ行", [("さ", "sa"), ("し", "shi"), ("す", "su"), ("せ", "se"), ("そ", "so")]),
    ("た行", [("た", "ta"), ("ち", "chi"), ("つ", "tsu"), ("て", "te"), ("と", "to")]),
    ("な行", [("な", "na"), ("に", "ni"), ("ぬ", "nu"), ("ね", "ne"), ("の", "no")]),
    ("は行", [("は", "ha"), ("ひ", "hi"), ("ふ", "fu"), ("へ", "he"), ("ほ", "ho")]),
    ("ま行", [("ま", "ma"), ("み", "mi"), ("む", "mu"), ("め", "me"), ("も", "mo")]),
    ("や行", [("や", "ya"), ("ゆ", "yu"), ("よ", "yo")]),
    ("ら行", [("ら", "ra"), ("り", "ri"), ("る", "ru"), ("れ", "re"), ("ろ", "ro")]),
    ("わ行", [("わ", "wa"), ("を", "wo")]),
    ("ん", [("ん", "n")]),
]

_HIRAGANA_DAKUON = [
    ("が行", [("が", "ga"), ("ぎ", "gi"), ("ぐ", "gu"), ("げ", "ge"), ("ご", "go")]),
    ("ざ行", [("ざ", "za"), ("じ", "ji"), ("ず", "zu"), ("ぜ", "ze"), ("ぞ", "zo")]),
    ("だ行", [("だ", "da"), ("ぢ", "ji"), ("づ", "zu"), ("で", "de"), ("ど", "do")]),
    ("ば行", [("ば", "ba"), ("び", "bi"), ("ぶ", "bu"), ("べ", "be"), ("ぼ", "bo")]),
    ("ぱ行", [("ぱ", "pa"), ("ぴ", "pi"), ("ぷ", "pu"), ("ぺ", "pe"), ("ぽ", "po")]),
]

_KATAKANA_SEION = [
    ("ア行", [("ア", "a"), ("イ", "i"), ("ウ", "u"), ("エ", "e"), ("オ", "o")]),
    ("カ行", [("カ", "ka"), ("キ", "ki"), ("ク", "ku"), ("ケ", "ke"), ("コ", "ko")]),
    ("サ行", [("サ", "sa"), ("シ", "shi"), ("ス", "su"), ("セ", "se"), ("ソ", "so")]),
    ("タ行", [("タ", "ta"), ("チ", "chi"), ("ツ", "tsu"), ("テ", "te"), ("ト", "to")]),
    ("ナ行", [("ナ", "na"), ("ニ", "ni"), ("ヌ", "nu"), ("ネ", "ne"), ("ノ", "no")]),
    ("ハ行", [("ハ", "ha"), ("ヒ", "hi"), ("フ", "fu"), ("ヘ", "he"), ("ホ", "ho")]),
    ("マ行", [("マ", "ma"), ("ミ", "mi"), ("ム", "mu"), ("メ", "me"), ("モ", "mo")]),
    ("ヤ行", [("ヤ", "ya"), ("ユ", "yu"), ("ヨ", "yo")]),
    ("ラ行", [("ラ", "ra"), ("リ", "ri"), ("ル", "ru"), ("レ", "re"), ("ロ", "ro")]),
    ("ワ行", [("ワ", "wa"), ("ヲ", "wo")]),
    ("ン", [("ン", "n")]),
]

_KATAKANA_DAKUON = [
    ("ガ行", [("ガ", "ga"), ("ギ", "gi"), ("グ", "gu"), ("ゲ", "ge"), ("ゴ", "go")]),
    ("ザ行", [("ザ", "za"), ("ジ", "ji"), ("ズ", "zu"), ("ゼ", "ze"), ("ゾ", "zo")]),
    ("ダ行", [("ダ", "da"), ("ヂ", "ji"), ("ヅ", "zu"), ("デ", "de"), ("ド", "do")]),
    ("バ行", [("バ", "ba"), ("ビ", "bi"), ("ブ", "bu"), ("ベ", "be"), ("ボ", "bo")]),
    ("パ行", [("パ", "pa"), ("ピ", "pi"), ("プ", "pu"), ("ペ", "pe"), ("ポ", "po")]),
]


def _build_kana_items(script, rows, kind, start_order=0):
    items = []
    order = start_order
    for row_name, pairs in rows:
        for char, romaji in pairs:
            items.append(
                {
                    "key": f"{script}:{char}",
                    "char": char,
                    "romaji": romaji,
                    "script": script,
                    "script_label": SCRIPT_LABELS[script],
                    "kind": kind,
                    "group": row_name,
                    "group_order": order,
                }
            )
        order += 1
    return items


def _build_kana_groups(rows, kind, start_order=0):
    groups = []
    order = start_order
    for row_name, pairs in rows:
        groups.append(
            {
                "name": row_name,
                "order": order,
                "kind": kind,
                "items": [
                    {"char": char, "romaji": romaji} for char, romaji in pairs
                ],
            }
        )
        order += 1
    return groups


_HIRAGANA_ITEMS = _build_kana_items("hiragana", _HIRAGANA_SEION, "seion")
_HIRAGANA_ITEMS += _build_kana_items(
    "hiragana", _HIRAGANA_DAKUON, "dakuon", start_order=len(_HIRAGANA_SEION)
)
_KATAKANA_ITEMS = _build_kana_items("katakana", _KATAKANA_SEION, "seion")
_KATAKANA_ITEMS += _build_kana_items(
    "katakana", _KATAKANA_DAKUON, "dakuon", start_order=len(_KATAKANA_SEION)
)

KANA_GROUPS = {
    "hiragana": _build_kana_groups(_HIRAGANA_SEION, "seion")
    + _build_kana_groups(_HIRAGANA_DAKUON, "dakuon", start_order=len(_HIRAGANA_SEION)),
    "katakana": _build_kana_groups(_KATAKANA_SEION, "seion")
    + _build_kana_groups(_KATAKANA_DAKUON, "dakuon", start_order=len(_KATAKANA_SEION)),
}

KANA = {
    "hiragana": _HIRAGANA_ITEMS,
    "katakana": _KATAKANA_ITEMS,
}

KANA_INDEX = {}
for _script, _items in KANA.items():
    for _item in _items:
        KANA_INDEX[_item["key"]] = _item

KANA_COUNTS = {script: len(items) for script, items in KANA.items()}
KANA_TOTAL = sum(KANA_COUNTS.values())

# -------------------------------------------------------------- kanji data --
# Tuple: (char, on reading, kun reading, strokes, meaning, example word,
#         example reading, example meaning)
_KANJI_GROUPS = [
    (
        1,
        "Số đếm",
        "🔢",
        [
            ("一", "イチ・イツ", "ひと-つ", 1, "một", "一つ", "ひとつ", "một cái"),
            ("二", "ニ", "ふた-つ", 2, "hai", "二つ", "ふたつ", "hai cái"),
            ("三", "サン", "みっ-つ", 3, "ba", "三つ", "みっつ", "ba cái"),
            ("四", "シ", "よん・よっ-つ", 5, "bốn", "四つ", "よっつ", "bốn cái"),
            ("五", "ゴ", "いつ-つ", 4, "năm", "五つ", "いつつ", "năm cái"),
            ("六", "ロク", "むっ-つ", 4, "sáu", "六つ", "むっつ", "sáu cái"),
            ("七", "シチ", "なな-つ", 2, "bảy", "七つ", "ななつ", "bảy cái"),
            ("八", "ハチ", "やっ-つ", 2, "tám", "八つ", "やっつ", "tám cái"),
            ("九", "キュウ・ク", "ここの-つ", 2, "chín", "九つ", "ここのつ", "chín cái"),
            ("十", "ジュウ", "とお", 2, "mười", "十", "じゅう", "mười"),
        ],
    ),
    (
        2,
        "Số lớn & thời gian",
        "💰",
        [
            ("百", "ヒャク", "もも", 6, "trăm", "三百", "さんびゃく", "ba trăm"),
            ("千", "セン", "ち", 3, "nghìn", "千円", "せんえん", "một nghìn yên"),
            ("万", "マン", "", 3, "mười nghìn", "一万円", "いちまんえん", "mười nghìn yên"),
            ("円", "エン", "まる-い", 4, "đồng yên / tròn", "百円", "ひゃくえん", "một trăm yên"),
            ("年", "ネン", "とし", 6, "năm", "今年", "ことし", "năm nay"),
            ("月", "ゲツ・ガツ", "つき", 4, "tháng / mặt trăng", "月曜日", "げつようび", "thứ Hai"),
            ("日", "ニチ・ジツ", "ひ・か", 4, "ngày / mặt trời", "日本", "にほん", "Nhật Bản"),
            ("時", "ジ", "とき", 10, "giờ", "時間", "じかん", "thời gian"),
            ("分", "フン・ブン", "わ-ける", 4, "phút / chia", "五分", "ごふん", "năm phút"),
            ("半", "ハン", "なか-ば", 5, "nửa", "二時半", "にじはん", "hai giờ rưỡi"),
        ],
    ),
    (
        3,
        "Thời gian & thời tiết",
        "🕒",
        [
            ("今", "コン・キン", "いま", 4, "bây giờ", "今日", "きょう", "hôm nay"),
            ("何", "カ", "なに・なん", 7, "gì", "何時", "なんじ", "mấy giờ"),
            ("前", "ゼン", "まえ", 9, "phía trước", "午前", "ごぜん", "buổi sáng"),
            ("後", "ゴ・コウ", "あと・うし-ろ", 9, "phía sau", "午後", "ごご", "buổi chiều"),
            ("午", "ゴ", "", 4, "buổi trưa", "午前", "ごぜん", "buổi sáng"),
            ("毎", "マイ", "", 6, "mỗi", "毎日", "まいにち", "mỗi ngày"),
            ("週", "シュウ", "", 11, "tuần", "今週", "こんしゅう", "tuần này"),
            ("曜", "ヨウ", "", 18, "thứ (trong tuần)", "曜日", "ようび", "thứ trong tuần"),
            ("天", "テン", "あま", 4, "trời", "天気", "てんき", "thời tiết"),
            ("気", "キ・ケ", "", 6, "khí / tinh thần", "元気", "げんき", "khỏe mạnh"),
        ],
    ),
    (
        4,
        "Ngày & thiên nhiên",
        "🌿",
        [
            ("火", "カ", "ひ", 4, "lửa", "火曜日", "かようび", "thứ Ba"),
            ("水", "スイ", "みず", 4, "nước", "水曜日", "すいようび", "thứ Tư"),
            ("木", "モク・ボク", "き", 4, "cây / gỗ", "木曜日", "もくようび", "thứ Năm"),
            ("金", "キン・コン", "かね", 8, "vàng / tiền", "金曜日", "きんようび", "thứ Sáu"),
            ("土", "ド・ト", "つち", 3, "đất", "土曜日", "どようび", "thứ Bảy"),
            ("山", "サン", "やま", 3, "núi", "山", "やま", "núi"),
            ("川", "セン", "かわ", 3, "sông", "川", "かわ", "sông"),
            ("田", "デン", "た", 5, "ruộng", "田んぼ", "たんぼ", "ruộng lúa"),
            ("雨", "ウ", "あめ", 8, "mưa", "雨", "あめ", "mưa"),
            ("空", "クウ", "そら・あ-く", 8, "bầu trời / trống", "空", "そら", "bầu trời"),
        ],
    ),
    (
        5,
        "Biển & con người",
        "👨‍👩‍👧",
        [
            ("海", "カイ", "うみ", 9, "biển", "海", "うみ", "biển"),
            ("人", "ジン・ニン", "ひと", 2, "người", "日本人", "にほんじん", "người Nhật"),
            ("男", "ダン・ナン", "おとこ", 7, "nam giới", "男の人", "おとこのひと", "người đàn ông"),
            ("女", "ジョ", "おんな", 3, "nữ giới", "女の人", "おんなのひと", "người phụ nữ"),
            ("子", "シ", "こ", 3, "trẻ con", "子ども", "こども", "trẻ em"),
            ("父", "フ", "ちち", 4, "bố", "父", "ちち", "bố"),
            ("母", "ボ", "はは", 5, "mẹ", "母", "はは", "mẹ"),
            ("友", "ユウ", "とも", 4, "bạn bè", "友だち", "ともだち", "bạn bè"),
            ("先", "セン", "さき", 6, "trước / thầy cô", "先生", "せんせい", "thầy cô giáo"),
            ("生", "セイ・ショウ", "い-きる・う-まれる", 5, "sống / sinh", "学生", "がくせい", "học sinh"),
        ],
    ),
    (
        6,
        "Trường học & chữ nghĩa",
        "🏫",
        [
            ("学", "ガク", "まな-ぶ", 8, "học", "学生", "がくせい", "học sinh"),
            ("校", "コウ", "", 10, "trường học", "学校", "がっこう", "trường học"),
            ("本", "ホン", "もと", 5, "sách / gốc", "日本", "にほん", "Nhật Bản"),
            ("語", "ゴ", "かた-る", 14, "ngôn ngữ", "日本語", "にほんご", "tiếng Nhật"),
            ("名", "メイ・ミョウ", "な", 6, "tên", "名前", "なまえ", "tên"),
            ("文", "ブン", "ふみ", 4, "câu / văn", "文字", "もじ", "chữ viết"),
            ("字", "ジ", "あざ", 6, "chữ", "文字", "もじ", "chữ viết"),
            ("話", "ワ", "はな-す", 13, "nói chuyện", "電話", "でんわ", "điện thoại"),
            ("聞", "ブン", "き-く", 14, "nghe / hỏi", "聞く", "きく", "nghe"),
            ("言", "ゲン・ゴン", "い-う", 7, "nói", "言う", "いう", "nói"),
        ],
    ),
    (
        7,
        "Động từ thường dùng",
        "🏃",
        [
            ("読", "ドク", "よ-む", 14, "đọc", "読む", "よむ", "đọc"),
            ("書", "ショ", "か-く", 10, "viết", "書く", "かく", "viết"),
            ("見", "ケン", "み-る", 7, "nhìn / xem", "見る", "みる", "xem"),
            ("行", "コウ", "い-く", 6, "đi", "行く", "いく", "đi"),
            ("来", "ライ", "く-る", 7, "đến", "来る", "くる", "đến"),
            ("帰", "キ", "かえ-る", 10, "về nhà", "帰る", "かえる", "về nhà"),
            ("出", "シュツ", "で-る", 5, "ra ngoài", "出る", "でる", "ra ngoài"),
            ("入", "ニュウ", "はい-る", 2, "đi vào", "入る", "はいる", "đi vào"),
            ("食", "ショク", "た-べる", 9, "ăn", "食べる", "たべる", "ăn"),
            ("飲", "イン", "の-む", 12, "uống", "飲む", "のむ", "uống"),
        ],
    ),
    (
        8,
        "Sinh hoạt & cơ thể",
        "🖐️",
        [
            ("買", "バイ", "か-う", 12, "mua", "買う", "かう", "mua"),
            ("立", "リツ", "た-つ", 5, "đứng", "立つ", "たつ", "đứng"),
            ("休", "キュウ", "やす-む", 6, "nghỉ", "休む", "やすむ", "nghỉ"),
            ("手", "シュ", "て", 4, "tay", "手", "て", "tay"),
            ("目", "モク", "め", 5, "mắt", "目", "め", "mắt"),
            ("耳", "ジ", "みみ", 6, "tai", "耳", "みみ", "tai"),
            ("口", "コウ", "くち", 3, "miệng", "口", "くち", "miệng"),
            ("足", "ソク", "あし", 7, "chân", "足", "あし", "chân"),
            ("車", "シャ", "くるま", 7, "xe", "電車", "でんしゃ", "tàu điện"),
            ("電", "デン", "", 13, "điện", "電車", "でんしゃ", "tàu điện"),
        ],
    ),
    (
        9,
        "Tính từ",
        "📏",
        [
            ("大", "ダイ・タイ", "おお-きい", 3, "to / lớn", "大きい", "おおきい", "to lớn"),
            ("小", "ショウ", "ちい-さい", 3, "nhỏ", "小さい", "ちいさい", "nhỏ bé"),
            ("高", "コウ", "たか-い", 10, "cao / đắt", "高い", "たかい", "cao"),
            ("安", "アン", "やす-い", 6, "rẻ / yên ổn", "安い", "やすい", "rẻ"),
            ("新", "シン", "あたら-しい", 13, "mới", "新しい", "あたらしい", "mới"),
            ("古", "コ", "ふる-い", 5, "cũ", "古い", "ふるい", "cũ"),
            ("多", "タ", "おお-い", 6, "nhiều", "多い", "おおい", "nhiều"),
            ("少", "ショウ", "すく-ない", 4, "ít", "少ない", "すくない", "ít"),
            ("長", "チョウ", "なが-い", 8, "dài", "長い", "ながい", "dài"),
            ("短", "タン", "みじか-い", 12, "ngắn", "短い", "みじかい", "ngắn"),
        ],
    ),
    (
        10,
        "Màu sắc & nơi chốn",
        "🎨",
        [
            ("白", "ハク", "しろ-い", 5, "trắng", "白い", "しろい", "màu trắng"),
            ("黒", "コク", "くろ-い", 11, "đen", "黒い", "くろい", "màu đen"),
            ("赤", "セキ", "あか-い", 7, "đỏ", "赤い", "あかい", "màu đỏ"),
            ("青", "セイ", "あお-い", 8, "xanh", "青い", "あおい", "màu xanh"),
            ("店", "テン", "みせ", 8, "cửa hàng", "店", "みせ", "cửa hàng"),
            ("駅", "エキ", "", 14, "ga tàu", "駅", "えき", "ga tàu"),
            ("道", "ドウ", "みち", 12, "con đường", "道", "みち", "con đường"),
            ("国", "コク", "くに", 8, "đất nước", "国", "くに", "đất nước"),
            ("花", "カ", "はな", 7, "hoa", "花", "はな", "bông hoa"),
            ("犬", "ケン", "いぬ", 4, "con chó", "犬", "いぬ", "con chó"),
        ],
    ),
]

KANJI_GROUPS = []
KANJI = []
KANJI_INDEX = {}

for _group_id, _title, _emoji, _entries in _KANJI_GROUPS:
    _group_items = []
    for _char, _on, _kun, _strokes, _meaning, _word, _reading, _word_meaning in _entries:
        _item = {
            "key": f"kanji:{_char}",
            "char": _char,
            "on": _on,
            "kun": _kun,
            "strokes": _strokes,
            "meaning": _meaning,
            "group": _group_id,
            "group_title": _title,
            "example": {
                "word": _word,
                "reading": _reading,
                "meaning": _word_meaning,
            },
        }
        _group_items.append(_item)
        KANJI.append(_item)
        KANJI_INDEX[_item["key"]] = _item
    KANJI_GROUPS.append(
        {
            "id": _group_id,
            "title": _title,
            "emoji": _emoji,
            "items": _group_items,
        }
    )

KANJI_COUNT = len(KANJI)

ALL_KEYS = set(KANA_INDEX) | set(KANJI_INDEX)


def kana_payload():
    """Serialisable data for the kana screen (both scripts)."""
    return {
        "scripts": {
            script: {
                "label": SCRIPT_LABELS[script],
                "groups": KANA_GROUPS[script],
                "count": KANA_COUNTS[script],
            }
            for script in KANA
        },
        "total": KANA_TOTAL,
    }


def kanji_payload():
    return {"groups": KANJI_GROUPS, "count": KANJI_COUNT}


def item_kind(key):
    """Return 'hiragana', 'katakana' or 'kanji' for a progress key."""
    if key in KANJI_INDEX:
        return "kanji"
    if key.startswith("hiragana:"):
        return "hiragana"
    if key.startswith("katakana:"):
        return "katakana"
    return None
