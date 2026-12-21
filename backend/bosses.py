# -*- coding: utf-8 -*-
"""Boss battles: a milestone test every 5 sessions.

Each boss guards a 5-session leg of the N5 roadmap and asks 10 questions drawn
from that leg's 150 words (2 words per session). Correct answers damage the
boss; wrong answers cost the learner one heart.
"""

BOSSES = [
    {
        "number": 1,
        "name": "Mèo Ma Tinh Nghịch",
        "jp_name": "ねこまた",
        "emoji": "🐱",
        "days": [1, 2, 3, 4, 5],
        "hp": 80,
        "damage": 10,
        "hearts": 3,
        "theme": "Chào hỏi · Số đếm · Gia đình · Đồ ăn · Địa điểm",
        "taunt": "Nya nya! Ta là Mèo Ma canh cổng Buổi 1–5. Trả lời đúng 8 câu là ta chịu thua!",
        "win_line": "Nya... bé giỏi quá! Ta nhường cổng cho bé đi tiếp!",
        "lose_line": "Nya nya nya! Bé học thêm 5 buổi đầu rồi quay lại đấu với ta nhé!",
        "hit_lines": [
            "Nya! Đau quá!",
            "Meo meo! Bé giỏi thật đấy!",
            "Ui da! Râu của ta rụng mất rồi!",
            "Nya! Ta sắp không đỡ nổi rồi!",
        ],
        "mock_lines": [
            "Nya nya! Chưa đúng đâu nhé!",
            "Meo meo! Bé nhớ học lại Buổi 1–5 nhé!",
            "Hí hí! Ta chặn được câu này rồi!",
        ],
    },
    {
        "number": 2,
        "name": "Thần Sấm Nhí",
        "jp_name": "かみなり",
        "emoji": "⚡",
        "days": [6, 7, 8, 9, 10],
        "hp": 80,
        "damage": 10,
        "hearts": 3,
        "theme": "Động từ · Tính từ & màu sắc · Đồ vật trong nhà · Quần áo · Cơ thể",
        "taunt": "Ầm ầm! Ta là Thần Sấm Nhí. Bé có dám đọ 10 câu từ vựng Buổi 6–10 với ta không?",
        "win_line": "Rẹt rẹt... bé nhanh hơn cả tia chớp! Ta bái phục!",
        "lose_line": "Ầm! Bé về ôn lại Buổi 6–10 rồi quay lại nhé, ta chờ!",
        "hit_lines": [
            "Ầm! Bé nhanh như chớp vậy!",
            "Rẹt! Ta bị bé đánh trúng rồi!",
            "Oa! Tia sét của ta yếu đi rồi!",
            "Không thể tin nổi! Bé giỏi quá!",
        ],
        "mock_lines": [
            "Khà khà! Bé chậm hơn tia chớp của ta rồi!",
            "Ầm! Câu này ta thắng nhé!",
            "Hí hí! Bé học lại Buổi 6–10 đi nào!",
        ],
    },
    {
        "number": 3,
        "name": "Rồng Nước Mizuchi",
        "jp_name": "みずち",
        "emoji": "🐉",
        "days": [11, 12, 13, 14, 15],
        "hp": 80,
        "damage": 10,
        "hearts": 3,
        "theme": "Trường học · Nghề nghiệp · Giao thông · Thời tiết · Động vật",
        "taunt": "Gừừ... Ta là Rồng Nước Mizuchi. Vượt qua 10 câu hỏi Buổi 11–15, ta sẽ mở đường!",
        "win_line": "Khà khà! Bé giỏi lắm! Dòng nước này nhường lối cho bé!",
        "lose_line": "Ối ồi! Bé hãy ôn lại Buổi 11–15 rồi quay lại, ta sẽ đợi ở đây!",
        "hit_lines": [
            "Gừừ! Bé làm ta choáng rồi!",
            "Oa! Dòng nước của ta bị chặn lại!",
            "Khà khà! Bé mạnh thật đấy!",
            "Ái! Vảy rồng của ta trầy mất rồi!",
        ],
        "mock_lines": [
            "Khà khà! Sóng của ta cuốn câu trả lời đi rồi!",
            "Gừừ! Chưa đúng đâu nhé!",
            "Bé ôn lại Buổi 11–15 rồi quay lại nhé!",
        ],
    },
    {
        "number": 4,
        "name": "Quỷ Gió Tengu",
        "jp_name": "てんぐ",
        "emoji": "👺",
        "days": [16, 17, 18, 19, 20],
        "hp": 80,
        "damage": 10,
        "hearts": 3,
        "theme": "Thể thao · Mua sắm · Nhà cửa · Thành phố · Động từ thường ngày",
        "taunt": "Hừm! Ta là Quỷ Gió Tengu. Gió của ta thổi bay những ai chưa thuộc Buổi 16–20!",
        "win_line": "Hừ... Bé đúng là đối thủ xứng tầm! Ta nhận thua!",
        "lose_line": "Ha ha! Bé về luyện thêm Buổi 16–20 rồi thách đấu lại ta nhé!",
        "hit_lines": [
            "Hừm! Bé khá lắm!",
            "Gió của ta bay mất rồi!",
            "Ối! Cánh của ta rối hết rồi!",
            "Khà khà! Bé đúng là cao thủ!",
        ],
        "mock_lines": [
            "Ha ha! Gió của ta thổi bay đáp án rồi!",
            "Hừm! Câu này ta thắng nhé!",
            "Bé luyện thêm Buổi 16–20 đi nào!",
        ],
    },
    {
        "number": 5,
        "name": "Đại Quỷ Vương N5",
        "jp_name": "おにだいまおう",
        "emoji": "👹",
        "days": [21, 22, 23, 24, 25],
        "hp": 80,
        "damage": 10,
        "hearts": 3,
        "theme": "Tính từ & cảm xúc · Trạng từ · Thời gian · Du lịch · Ôn tập",
        "taunt": "Gừừừ! Ta là Đại Quỷ Vương N5, kẻ canh cổng cuối cùng! Bé đã sẵn sàng chưa?",
        "win_line": "KHÔNG THỂ TIN NỔI! Bé đã chinh phục trọn vẹn N5! Ta trao vương miện cho bé!",
        "lose_line": "Gừừ! Chỉ còn một bước nữa thôi! Ôn lại Buổi 21–25 rồi quay lại hạ ta nhé!",
        "hit_lines": [
            "Gừừ! Không thể tin nổi!",
            "Ta... ta choáng rồi!",
            "Ái! Sừng của ta bị bé đánh trúng!",
            "Khà khà! Bé đúng là đối thủ của ta!",
        ],
        "mock_lines": [
            "Gừừừ! Bé vẫn chưa đủ sức đâu!",
            "Hí hí! Câu này ta thắng nhé!",
            "Ôn lại Buổi 21–25 rồi quay lại thách đấu ta!",
        ],
    },
]

BOSS_BY_NUMBER = {boss["number"]: boss for boss in BOSSES}


def required_correct(boss):
    """Number of correct answers needed to drain the boss HP bar."""
    return (boss["hp"] + boss["damage"] - 1) // boss["damage"]


def boss_public(boss):
    """Serializable boss description (without questions)."""
    return {
        "number": boss["number"],
        "name": boss["name"],
        "jp_name": boss["jp_name"],
        "emoji": boss["emoji"],
        "day_start": boss["days"][0],
        "day_end": boss["days"][-1],
        "days": boss["days"],
        "hp": boss["hp"],
        "damage": boss["damage"],
        "hearts": boss["hearts"],
        "theme": boss["theme"],
        "taunt": boss["taunt"],
        "win_line": boss["win_line"],
        "lose_line": boss["lose_line"],
        "hit_lines": list(boss["hit_lines"]),
        "mock_lines": list(boss["mock_lines"]),
        "required_correct": required_correct(boss),
    }
