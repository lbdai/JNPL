# -*- coding: utf-8 -*-
"""Role-play dialogues: a mascot guides the child through a short conversation.

Each turn shows a character line, then the child picks the sentence that
completes the dialogue. All Japanese is N5-level and reuses the daily pattern.
"""

SCENARIOS = [
    {
        "day_number": 1,
        "title": "Ngày đầu ở trường Sakura",
        "setting": "Sân trường tiểu học Sakura",
        "pattern": "〜は〜です",
        "character": {"name": "Kitsune-chan", "emoji": "🦊", "role": "Bạn học mới"},
        "intro": "Kitsune-chan chạy đến chào bé trong ngày đầu nhập học.",
        "turns": [
            {
                "line": {
                    "jp": "こんにちは！はじめまして！",
                    "reading": "Konnichiwa! Hajimemashite!",
                    "meaning": "Xin chào! Rất vui được gặp bạn!",
                },
                "question": "Bé hãy chào lại và giới thiệu tên mình nhé!",
                "hint": "Dùng mẫu 〜は〜です: わたしは + tên + です.",
                "options": [
                    {
                        "jp": "こんにちは！わたしはハナです。",
                        "reading": "Konnichiwa! Watashi wa Hana desu.",
                        "meaning": "Xin chào! Tôi là Hana.",
                        "correct": True,
                    },
                    {
                        "jp": "ありがとうございます。",
                        "reading": "Arigatou gozaimasu.",
                        "meaning": "Cảm ơn ạ.",
                    },
                    {
                        "jp": "さようなら。",
                        "reading": "Sayounara.",
                        "meaning": "Tạm biệt.",
                    },
                ],
                "success": {
                    "jp": "はじめまして、ハナちゃん！わたしはキツネです。",
                    "reading": "Hajimemashite, Hana-chan! Watashi wa Kitsune desu.",
                    "meaning": "Rất vui được gặp Hana! Tôi là Kitsune.",
                },
            },
            {
                "line": {
                    "jp": "ハナちゃんは がくせいですか。",
                    "reading": "Hana-chan wa gakusei desu ka.",
                    "meaning": "Hana có phải là học sinh không?",
                },
                "question": "Bé trả lời rằng mình là học sinh nhé!",
                "hint": "Trả lời bắt đầu bằng はい, rồi わたしは〜です.",
                "options": [
                    {
                        "jp": "はい、わたしは がくせいです。",
                        "reading": "Hai, watashi wa gakusei desu.",
                        "meaning": "Vâng, tôi là học sinh.",
                        "correct": True,
                    },
                    {
                        "jp": "いいえ、わたしは いぬです。",
                        "reading": "Iie, watashi wa inu desu.",
                        "meaning": "Không, tôi là con chó.",
                    },
                    {
                        "jp": "はい、がくせいですか。",
                        "reading": "Hai, gakusei desu ka.",
                        "meaning": "Vâng, là học sinh phải không?",
                    },
                ],
                "success": {
                    "jp": "すごい！いっしょに べんきょうしましょう。",
                    "reading": "Sugoi! Issho ni benkyou shimashou.",
                    "meaning": "Tuyệt quá! Cùng học nhé.",
                },
            },
            {
                "line": {
                    "jp": "きょうは いい てんきですね。",
                    "reading": "Kyou wa ii tenki desu ne.",
                    "meaning": "Hôm nay trời đẹp nhỉ.",
                },
                "question": "Bé hãy nói “Vâng, đúng vậy nhỉ!”",
                "hint": "そうですね = đúng vậy nhỉ.",
                "options": [
                    {
                        "jp": "はい、そうですね。",
                        "reading": "Hai, sou desu ne.",
                        "meaning": "Vâng, đúng vậy nhỉ.",
                        "correct": True,
                    },
                    {
                        "jp": "いいえ、みずです。",
                        "reading": "Iie, mizu desu.",
                        "meaning": "Không, là nước.",
                    },
                    {
                        "jp": "おやすみなさい。",
                        "reading": "Oyasuminasai.",
                        "meaning": "Chúc ngủ ngon.",
                    },
                ],
                "success": {
                    "jp": "えへへ、また あしたね！",
                    "reading": "Ehehe, mata ashita ne!",
                    "meaning": "Hihi, mai gặp lại nhé!",
                },
            },
        ],
    },
    {
        "day_number": 2,
        "title": "Hỏi giờ và thứ trong tuần",
        "setting": "Lớp học buổi sáng",
        "pattern": "〜は〜ですか",
        "character": {"name": "Usagi-chan", "emoji": "🐰", "role": "Bạn cùng lớp"},
        "intro": "Usagi-chan quên mất giờ và thứ, bé giúp bạn nhé!",
        "turns": [
            {
                "line": {
                    "jp": "あのう、いま なんじですか。",
                    "reading": "Anou, ima nanji desu ka.",
                    "meaning": "Ừm, bây giờ là mấy giờ?",
                },
                "question": "Bé trả lời: “Bây giờ là 3 giờ.”",
                "hint": "3 giờ = さんじ. Dùng 〜じ cho giờ.",
                "options": [
                    {
                        "jp": "いま さんじです。",
                        "reading": "Ima sanji desu.",
                        "meaning": "Bây giờ là 3 giờ.",
                        "correct": True,
                    },
                    {
                        "jp": "いま さんにんです。",
                        "reading": "Ima san nin desu.",
                        "meaning": "Bây giờ là 3 người.",
                    },
                    {
                        "jp": "いま さんじですか。",
                        "reading": "Ima sanji desu ka.",
                        "meaning": "Bây giờ là 3 giờ phải không?",
                    },
                ],
                "success": {
                    "jp": "ありがとう！さんじですね。",
                    "reading": "Arigatou! Sanji desu ne.",
                    "meaning": "Cảm ơn! 3 giờ nhỉ.",
                },
            },
            {
                "line": {
                    "jp": "きょうは なんようびですか。",
                    "reading": "Kyou wa nan youbi desu ka.",
                    "meaning": "Hôm nay là thứ mấy?",
                },
                "question": "Hôm nay là thứ Hai. Bé trả lời nhé!",
                "hint": "Thứ Hai = げつようび.",
                "options": [
                    {
                        "jp": "きょうは げつようびです。",
                        "reading": "Kyou wa getsuyoubi desu.",
                        "meaning": "Hôm nay là thứ Hai.",
                        "correct": True,
                    },
                    {
                        "jp": "きょうは げつようびですか。",
                        "reading": "Kyou wa getsuyoubi desu ka.",
                        "meaning": "Hôm nay là thứ Hai phải không?",
                    },
                    {
                        "jp": "きょうは いちじです。",
                        "reading": "Kyou wa ichiji desu.",
                        "meaning": "Hôm nay là 1 giờ.",
                    },
                ],
                "success": {
                    "jp": "そうですね！げつようびです。",
                    "reading": "Sou desu ne! Getsuyoubi desu.",
                    "meaning": "Đúng rồi! Là thứ Hai.",
                },
            },
            {
                "line": {
                    "jp": "あしたは にちようびですか。",
                    "reading": "Ashita wa nichiyoubi desu ka.",
                    "meaning": "Mai là Chủ nhật phải không?",
                },
                "question": "Mai không phải Chủ nhật mà là thứ Ba. Bé trả lời nhé!",
                "hint": "Phủ định bắt đầu bằng いいえ; thứ Ba = かようび.",
                "options": [
                    {
                        "jp": "いいえ、あしたは かようびです。",
                        "reading": "Iie, ashita wa kayoubi desu.",
                        "meaning": "Không, mai là thứ Ba.",
                        "correct": True,
                    },
                    {
                        "jp": "はい、あしたは にちようびです。",
                        "reading": "Hai, ashita wa nichiyoubi desu.",
                        "meaning": "Vâng, mai là Chủ nhật.",
                    },
                    {
                        "jp": "いいえ、あしたは ごごです。",
                        "reading": "Iie, ashita wa gogo desu.",
                        "meaning": "Không, mai là buổi chiều.",
                    },
                ],
                "success": {
                    "jp": "あ、そうですか。ありがとう！",
                    "reading": "A, sou desu ka. Arigatou!",
                    "meaning": "À, vậy à. Cảm ơn nhé!",
                },
            },
        ],
    },
    {
        "day_number": 3,
        "title": "Xem ảnh gia đình",
        "setting": "Góc ảnh gia đình",
        "pattern": "〜の〜",
        "character": {"name": "Panda-sensei", "emoji": "🐼", "role": "Thầy giáo"},
        "intro": "Panda-sensei khoe ảnh gia đình và hỏi về gia đình bé.",
        "turns": [
            {
                "line": {
                    "jp": "これは わたしの かぞくの しゃしんです。",
                    "reading": "Kore wa watashi no kazoku no shashin desu.",
                    "meaning": "Đây là ảnh gia đình tôi.",
                },
                "question": "Bé nói: “Đây là ảnh của tôi.”",
                "hint": "Dùng の để nối: わたし の しゃしん.",
                "options": [
                    {
                        "jp": "これは わたしの しゃしんです。",
                        "reading": "Kore wa watashi no shashin desu.",
                        "meaning": "Đây là ảnh của tôi.",
                        "correct": True,
                    },
                    {
                        "jp": "これは わたしは しゃしんです。",
                        "reading": "Kore wa watashi wa shashin desu.",
                        "meaning": "Đây là tôi là ảnh.",
                    },
                    {
                        "jp": "これは わたしを しゃしんです。",
                        "reading": "Kore wa watashi o shashin desu.",
                        "meaning": "Đây là ảnh tôi (sai trợ từ).",
                    },
                ],
                "success": {
                    "jp": "そうですね！わたしの しゃしんですね。",
                    "reading": "Sou desu ne! Watashi no shashin desu ne.",
                    "meaning": "Đúng rồi! Ảnh của bạn nhỉ.",
                },
            },
            {
                "line": {
                    "jp": "この ひとは だれですか。",
                    "reading": "Kono hito wa dare desu ka.",
                    "meaning": "Người này là ai?",
                },
                "question": "Bé giới thiệu: “Đây là mẹ của tôi.”",
                "hint": "Mẹ = おかあさん. Dùng わたしの おかあさん.",
                "options": [
                    {
                        "jp": "これは わたしの おかあさんです。",
                        "reading": "Kore wa watashi no okaasan desu.",
                        "meaning": "Đây là mẹ của tôi.",
                        "correct": True,
                    },
                    {
                        "jp": "これは わたしの おとうさんです。",
                        "reading": "Kore wa watashi no otousan desu.",
                        "meaning": "Đây là bố của tôi.",
                    },
                    {
                        "jp": "これは おかあさんの わたしです。",
                        "reading": "Kore wa okaasan no watashi desu.",
                        "meaning": "Đây là tôi của mẹ.",
                    },
                ],
                "success": {
                    "jp": "おかあさんは やさしそうですね。",
                    "reading": "Okaasan wa yasashisou desu ne.",
                    "meaning": "Mẹ bạn trông hiền quá nhỉ.",
                },
            },
            {
                "line": {
                    "jp": "ハナちゃんの おとうさんは せんせいですか。",
                    "reading": "Hana-chan no otousan wa sensei desu ka.",
                    "meaning": "Bố của Hana là giáo viên phải không?",
                },
                "question": "Bé trả lời: “Vâng, bố tôi là giáo viên.”",
                "hint": "はい + わたしの おとうさんは せんせいです.",
                "options": [
                    {
                        "jp": "はい、わたしの おとうさんは せんせいです。",
                        "reading": "Hai, watashi no otousan wa sensei desu.",
                        "meaning": "Vâng, bố tôi là giáo viên.",
                        "correct": True,
                    },
                    {
                        "jp": "はい、わたしの せんせいは おとうさんです。",
                        "reading": "Hai, watashi no sensei wa otousan desu.",
                        "meaning": "Vâng, giáo viên của tôi là bố tôi.",
                    },
                    {
                        "jp": "いいえ、わたしの おとうさんは せんせいです。",
                        "reading": "Iie, watashi no otousan wa sensei desu.",
                        "meaning": "Không, bố tôi là giáo viên.",
                    },
                ],
                "success": {
                    "jp": "すてきですね！",
                    "reading": "Suteki desu ne!",
                    "meaning": "Hay quá nhỉ!",
                },
            },
        ],
    },
    {
        "day_number": 4,
        "title": "Gọi món ở quán ramen",
        "setting": "Quán ramen nhỏ",
        "pattern": "〜をください",
        "character": {"name": "Neko-san", "emoji": "🐱", "role": "Nhân viên quán"},
        "intro": "Neko-san đón bé vào quán và chờ bé gọi món.",
        "turns": [
            {
                "line": {
                    "jp": "いらっしゃいませ！なにを たべますか。",
                    "reading": "Irasshaimase! Nani o tabemasu ka.",
                    "meaning": "Chào mừng! Bạn ăn gì?",
                },
                "question": "Bé gọi: “Cho tôi ramen.”",
                "hint": "Gọi món dùng を + ください.",
                "options": [
                    {
                        "jp": "ラーメンを ください。",
                        "reading": "Raamen o kudasai.",
                        "meaning": "Cho tôi ramen.",
                        "correct": True,
                    },
                    {
                        "jp": "ラーメンは ください。",
                        "reading": "Raamen wa kudasai.",
                        "meaning": "Ramen thì cho tôi (sai trợ từ).",
                    },
                    {
                        "jp": "ラーメンが ください。",
                        "reading": "Raamen ga kudasai.",
                        "meaning": "Ramen cho tôi (sai trợ từ).",
                    },
                ],
                "success": {
                    "jp": "はい、ラーメンですね！",
                    "reading": "Hai, raamen desu ne!",
                    "meaning": "Vâng, ramen nhé!",
                },
            },
            {
                "line": {
                    "jp": "のみものは なにが いいですか。",
                    "reading": "Nomimono wa nani ga ii desu ka.",
                    "meaning": "Đồ uống bạn muốn gì?",
                },
                "question": "Bé gọi: “Cho tôi nước.”",
                "hint": "Nước = みず; dùng みずを ください.",
                "options": [
                    {
                        "jp": "みずを ください。",
                        "reading": "Mizu o kudasai.",
                        "meaning": "Cho tôi nước.",
                        "correct": True,
                    },
                    {
                        "jp": "みずは ください。",
                        "reading": "Mizu wa kudasai.",
                        "meaning": "Nước thì cho tôi (sai trợ từ).",
                    },
                    {
                        "jp": "みずを どうぞ。",
                        "reading": "Mizu o douzo.",
                        "meaning": "Mời bạn nước.",
                    },
                ],
                "success": {
                    "jp": "はい、みずですね。",
                    "reading": "Hai, mizu desu ne.",
                    "meaning": "Vâng, nước nhé.",
                },
            },
            {
                "line": {
                    "jp": "おかしも いかがですか。",
                    "reading": "Okashi mo ikaga desu ka.",
                    "meaning": "Bánh kẹo thì sao ạ?",
                },
                "question": "Bé từ chối lịch sự: “Không, cảm ơn.”",
                "hint": "Từ chối lịch sự: いいえ、けっこうです.",
                "options": [
                    {
                        "jp": "いいえ、けっこうです。",
                        "reading": "Iie, kekkou desu.",
                        "meaning": "Không, cảm ơn.",
                        "correct": True,
                    },
                    {
                        "jp": "はい、おかしを ください。",
                        "reading": "Hai, okashi o kudasai.",
                        "meaning": "Vâng, cho tôi bánh kẹo.",
                    },
                    {
                        "jp": "いいえ、おかしです。",
                        "reading": "Iie, okashi desu.",
                        "meaning": "Không, là bánh kẹo.",
                    },
                ],
                "success": {
                    "jp": "かしこまりました！おまちください。",
                    "reading": "Kashikomarimashita! Omachi kudasai.",
                    "meaning": "Tôi hiểu rồi! Xin chờ chút.",
                },
            },
        ],
    },
    {
        "day_number": 5,
        "title": "Tìm chú chó trong phòng",
        "setting": "Phòng khách ấm áp",
        "pattern": "〜に〜があります／います",
        "character": {"name": "Pochi", "emoji": "🐶", "role": "Chú chó nhỏ"},
        "intro": "Pochi trốn trong phòng. Bé miêu tả đồ vật và tìm Pochi nhé!",
        "turns": [
            {
                "line": {
                    "jp": "ワン！ワン！",
                    "reading": "Wan! Wan!",
                    "meaning": "Gâu! Gâu!",
                },
                "question": "Bé nói: “Trong phòng có một con chó.”",
                "hint": "Người và động vật dùng がいます.",
                "options": [
                    {
                        "jp": "へやに いぬが います。",
                        "reading": "Heya ni inu ga imasu.",
                        "meaning": "Trong phòng có một con chó.",
                        "correct": True,
                    },
                    {
                        "jp": "へやに いぬが あります。",
                        "reading": "Heya ni inu ga arimasu.",
                        "meaning": "Trong phòng có con chó (sai: dùng cho đồ vật).",
                    },
                    {
                        "jp": "へやは いぬが います。",
                        "reading": "Heya wa inu ga imasu.",
                        "meaning": "Phòng thì có con chó (sai trợ từ).",
                    },
                ],
                "success": {
                    "jp": "ワン！（わたしは ここだよ！）",
                    "reading": "Wan! (Watashi wa koko da yo!)",
                    "meaning": "Gâu! (Tớ ở đây nè!)",
                },
            },
            {
                "line": {
                    "jp": "テーブルの うえに なにが ありますか。",
                    "reading": "Teeburu no ue ni nani ga arimasu ka.",
                    "meaning": "Trên bàn có gì?",
                },
                "question": "Bé trả lời: “Trên bàn có một quả táo.”",
                "hint": "Táo = りんご; đồ vật dùng があります.",
                "options": [
                    {
                        "jp": "テーブルの うえに りんごが あります。",
                        "reading": "Teeburu no ue ni ringo ga arimasu.",
                        "meaning": "Trên bàn có một quả táo.",
                        "correct": True,
                    },
                    {
                        "jp": "テーブルの うえに りんごが います。",
                        "reading": "Teeburu no ue ni ringo ga imasu.",
                        "meaning": "Trên bàn có quả táo (sai: dùng cho người).",
                    },
                    {
                        "jp": "テーブルに うえが りんごです。",
                        "reading": "Teeburu ni ue ga ringo desu.",
                        "meaning": "Trên bàn là quả táo (sai cấu trúc).",
                    },
                ],
                "success": {
                    "jp": "ワン！りんごだ！",
                    "reading": "Wan! Ringo da!",
                    "meaning": "Gâu! Táo kìa!",
                },
            },
            {
                "line": {
                    "jp": "いぬは どこに いますか。",
                    "reading": "Inu wa doko ni imasu ka.",
                    "meaning": "Con chó ở đâu?",
                },
                "question": "Bé trả lời: “Con chó ở dưới bàn.”",
                "hint": "Dưới = した; động vật dùng います.",
                "options": [
                    {
                        "jp": "いぬは テーブルの したに います。",
                        "reading": "Inu wa teeburu no shita ni imasu.",
                        "meaning": "Con chó ở dưới bàn.",
                        "correct": True,
                    },
                    {
                        "jp": "いぬは テーブルの したに あります。",
                        "reading": "Inu wa teeburu no shita ni arimasu.",
                        "meaning": "Con chó ở dưới bàn (sai: dùng cho đồ vật).",
                    },
                    {
                        "jp": "いぬは テーブルを したです。",
                        "reading": "Inu wa teeburu o shita desu.",
                        "meaning": "Con chó là dưới bàn (sai trợ từ).",
                    },
                ],
                "success": {
                    "jp": "ワン！みつけた！",
                    "reading": "Wan! Mitsuketa!",
                    "meaning": "Gâu! Tìm thấy rồi!",
                },
            },
        ],
    },
    {
        "day_number": 6,
        "title": "Ước mơ của bé",
        "setting": "Công viên thành phố",
        "pattern": "〜たいです",
        "character": {"name": "Kuma-kun", "emoji": "🐻", "role": "Bạn thân"},
        "intro": "Kuma-kun và bé ngồi trên ghế đá, kể nhau nghe điều mình muốn làm.",
        "turns": [
            {
                "line": {
                    "jp": "わたしは にほんに いきたいです。ハナちゃんは？",
                    "reading": "Watashi wa Nihon ni ikitai desu. Hana-chan wa?",
                    "meaning": "Tớ muốn đi Nhật. Còn bạn?",
                },
                "question": "Bé nói: “Tôi muốn học tiếng Nhật.”",
                "hint": "べんきょうします → べんきょうしたいです.",
                "options": [
                    {
                        "jp": "わたしは にほんごを べんきょうしたいです。",
                        "reading": "Watashi wa nihongo o benkyou shitai desu.",
                        "meaning": "Tôi muốn học tiếng Nhật.",
                        "correct": True,
                    },
                    {
                        "jp": "わたしは にほんごを べんきょうしますたいです。",
                        "reading": "Watashi wa nihongo o benkyou shimasu tai desu.",
                        "meaning": "Sai: không giữ ます trước たい.",
                    },
                    {
                        "jp": "わたしは にほんごが べんきょうたいです。",
                        "reading": "Watashi wa nihongo ga benkyou tai desu.",
                        "meaning": "Sai: thiếu し và sai trợ từ.",
                    },
                ],
                "success": {
                    "jp": "いいですね！いっしょに がんばりましょう！",
                    "reading": "Ii desu ne! Issho ni ganbarimashou!",
                    "meaning": "Hay quá! Cùng cố gắng nhé!",
                },
            },
            {
                "line": {
                    "jp": "なにを たべたいですか。",
                    "reading": "Nani o tabetai desu ka.",
                    "meaning": "Bạn muốn ăn gì?",
                },
                "question": "Bé nói: “Tôi muốn ăn sushi.”",
                "hint": "すし + を + たべたいです.",
                "options": [
                    {
                        "jp": "すしを たべたいです。",
                        "reading": "Sushi o tabetai desu.",
                        "meaning": "Tôi muốn ăn sushi.",
                        "correct": True,
                    },
                    {
                        "jp": "すしを たべますたいです。",
                        "reading": "Sushi o tabemasu tai desu.",
                        "meaning": "Sai: không giữ ます trước たい.",
                    },
                    {
                        "jp": "すしは たべたいですか。",
                        "reading": "Sushi wa tabetai desu ka.",
                        "meaning": "Bạn có muốn ăn sushi không?",
                    },
                ],
                "success": {
                    "jp": "すし、おいしいですよね！",
                    "reading": "Sushi, oishii desu yo ne!",
                    "meaning": "Sushi ngon nhỉ!",
                },
            },
            {
                "line": {
                    "jp": "あした、なにを したいですか。",
                    "reading": "Ashita, nani o shitai desu ka.",
                    "meaning": "Mai bạn muốn làm gì?",
                },
                "question": "Bé nói: “Mai tôi muốn đi công viên.”",
                "hint": "Đi đến đâu dùng に: こうえんに いきたいです.",
                "options": [
                    {
                        "jp": "あした、こうえんに いきたいです。",
                        "reading": "Ashita, kouen ni ikitai desu.",
                        "meaning": "Mai tôi muốn đi công viên.",
                        "correct": True,
                    },
                    {
                        "jp": "あした、こうえんを いきたいです。",
                        "reading": "Ashita, kouen o ikitai desu.",
                        "meaning": "Sai trợ từ: dùng を.",
                    },
                    {
                        "jp": "あした、こうえんに いきますたいです。",
                        "reading": "Ashita, kouen ni ikimasu tai desu.",
                        "meaning": "Sai: không giữ ます trước たい.",
                    },
                ],
                "success": {
                    "jp": "たのしみですね！",
                    "reading": "Tanoshimi desu ne!",
                    "meaning": "Vui quá nhỉ!",
                },
            },
        ],
    },
    {
        "day_number": 7,
        "title": "Cùng chăm khu vườn",
        "setting": "Khu vườn sau nhà",
        "pattern": "〜てください",
        "character": {"name": "Penguin-sensei", "emoji": "🐧", "role": "Thầy giáo"},
        "intro": "Penguin-sensei cùng bé chăm hoa và dọn khu vườn.",
        "turns": [
            {
                "line": {
                    "jp": "はなが きれいですね。みずを あげましょう。",
                    "reading": "Hana ga kirei desu ne. Mizu o agemashou.",
                    "meaning": "Hoa đẹp nhỉ. Tưới nước thôi.",
                },
                "question": "Bé nói: “Hãy tưới nước cho hoa.”",
                "hint": "あげます → あげて + ください.",
                "options": [
                    {
                        "jp": "みずを あげてください。",
                        "reading": "Mizu o agete kudasai.",
                        "meaning": "Hãy tưới nước.",
                        "correct": True,
                    },
                    {
                        "jp": "みずを あげますください。",
                        "reading": "Mizu o agemasu kudasai.",
                        "meaning": "Sai: không dùng ます trước ください.",
                    },
                    {
                        "jp": "みずを あげたいください。",
                        "reading": "Mizu o agetai kudasai.",
                        "meaning": "Sai: たい không đi với ください.",
                    },
                ],
                "success": {
                    "jp": "はい、ありがとう！",
                    "reading": "Hai, arigatou!",
                    "meaning": "Vâng, cảm ơn nhé!",
                },
            },
            {
                "line": {
                    "jp": "まどを あけても いいですか。",
                    "reading": "Mado o akete mo ii desu ka.",
                    "meaning": "Mở cửa sổ được không?",
                },
                "question": "Thầy bảo: “Hãy mở cửa sổ.”",
                "hint": "あけます → あけて + ください.",
                "options": [
                    {
                        "jp": "まどを あけてください。",
                        "reading": "Mado o akete kudasai.",
                        "meaning": "Hãy mở cửa sổ.",
                        "correct": True,
                    },
                    {
                        "jp": "まどを あけますください。",
                        "reading": "Mado o akemasu kudasai.",
                        "meaning": "Sai: không dùng ます trước ください.",
                    },
                    {
                        "jp": "まどを あけないでください。",
                        "reading": "Mado o akanaide kudasai.",
                        "meaning": "Hãy đừng mở cửa sổ.",
                    },
                ],
                "success": {
                    "jp": "ありがとう！きもちが いいですね。",
                    "reading": "Arigatou! Kimochi ga ii desu ne.",
                    "meaning": "Cảm ơn! Dễ chịu quá nhỉ.",
                },
            },
            {
                "line": {
                    "jp": "つぎは なにを しましょうか。",
                    "reading": "Tsugi wa nani o shimashou ka.",
                    "meaning": "Tiếp theo làm gì nhỉ?",
                },
                "question": "Bé nói: “Hãy đọc sách.”",
                "hint": "よみます → よんで + ください.",
                "options": [
                    {
                        "jp": "ほんを よんでください。",
                        "reading": "Hon o yonde kudasai.",
                        "meaning": "Hãy đọc sách.",
                        "correct": True,
                    },
                    {
                        "jp": "ほんを よみてください。",
                        "reading": "Hon o yomite kudasai.",
                        "meaning": "Sai: よみます đổi thành よんで.",
                    },
                    {
                        "jp": "ほんを よむください。",
                        "reading": "Hon o yomu kudasai.",
                        "meaning": "Sai: thiếu dạng て.",
                    },
                ],
                "success": {
                    "jp": "いいですね！いっしょに よみましょう。",
                    "reading": "Ii desu ne! Issho ni yomimashou.",
                    "meaning": "Hay quá! Cùng đọc nhé.",
                },
            },
        ],
    },
]
