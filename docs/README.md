# Tài liệu dự án JPNL

> Tài liệu tổng quan dự án **JPNL – Bé học tiếng Nhật N5**. Nội dung được đối chiếu với mã nguồn hiện tại trong `backend/`, `frontend/`, `init.sql` và `docker-compose.yml`. `README.md` ở thư mục gốc còn một số hướng dẫn cũ; dùng tài liệu này làm mô tả trạng thái hiện tại.

## 1. Mục đích

JPNL là ứng dụng web giúp người mới học tiếng Nhật theo lộ trình 25 buổi N5, kèm lộ trình ngữ pháp mở rộng N5 → N1. Mỗi buổi có từ vựng, mẫu ngữ pháp/câu, bài kiểm tra và hoạt động luyện tập. Người học tạo tài khoản và đăng nhập để lưu riêng tiến độ, điểm kinh nghiệm và huy hiệu của mình.

### Chức năng chính

- Đăng ký / đăng nhập tài khoản; mọi API nghiệp vụ yêu cầu token phiên (Bearer token).
- Lộ trình 25 buổi, dự kiến 30 từ vựng và một mẫu câu mỗi buổi (750 từ tổng cộng).
- Thẻ từ vựng và hình minh họa emoji; trạng thái ghi nhớ và tiến độ theo ngày.
- Quiz theo buổi và lịch sử kết quả.
- Năm trận Boss theo từng chặng 5 buổi.
- Trò chơi từ vựng và hoạt động nhập vai.
- Học bảng chữ cái tại `/kana`: Hiragana, Katakana và 100 chữ Kanji N5 với thẻ học, bảng chữ, luyện tập trắc nghiệm và phát âm.
- Học cấu trúc câu / ngữ pháp tại `/sentences` (hoặc `/grammar`): 200 mẫu câu JLPT N5 → N1 (40 mẫu/cấp độ) với thẻ học, danh sách theo nhóm, luyện tập trắc nghiệm và phát âm.
- Hệ thống điểm kinh nghiệm, cấp độ, huy hiệu và bảng tổng hợp điểm theo từng tài khoản (`/api/score`).

## 2. Công nghệ và kiến trúc

| Thành phần | Công nghệ | Vai trò |
|---|---|---|
| Frontend | React 18, Vite, CSS | Giao diện học tập và gọi REST API |
| Backend | Python 3.12, Flask | REST API và phục vụ bản frontend build |
| Cơ sở dữ liệu | MySQL 8, PyMySQL | Giáo trình, tiến độ và kết quả học |
| Triển khai | Docker Compose | MySQL và backend; Vite chạy riêng khi phát triển |

Luồng chuẩn: trình duyệt → frontend → `/api/*` → Flask → MySQL. Khi chạy Vite, proxy trong `frontend/vite.config.js` chuyển `/api` sang `http://localhost:5000`. Khi chạy bản build, Flask phục vụ nội dung trong `frontend/dist/`.

## 3. Cấu trúc thư mục

```text
JPNL/
├── backend/
│   ├── app.py              # Flask app, API routes, auth, static serving
│   ├── auth.py             # Kiểm tra tài khoản, băm mật khẩu, phiên đăng nhập
│   ├── scoring.py          # Luật điểm, cấp độ, huy hiệu, tổng hợp /api/score
│   ├── seed.py             # Kết nối DB, tạo/cập nhật schema và seed dữ liệu
│   ├── curriculum.py       # Giáo trình và từ vựng
│   ├── curriculum_n5.py    # Dữ liệu giáo trình N5 bổ sung
│   ├── bosses.py           # Cấu hình Boss
│   ├── kana.py             # Dữ liệu Hiragana, Katakana, Kanji N5 và helper
│   ├── sentences.py        # Helper đọc dữ liệu cấu trúc câu N5–N1 từ database
│   ├── sentence_seed.json  # Snapshot khởi tạo 200 mẫu câu (chỉ nạp khi bảng trống)
│   ├── roleplay.py         # Kịch bản nhập vai
│   └── requirements.txt    # Thư viện Python
├── frontend/
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   ├── src/
│   │   ├── index.jsx       # Entry hiện tại; cổng đăng nhập, nạp app phục hồi, gắn /kana và /sentences
│   │   ├── KanaKanji.jsx   # Trang học Hiragana/Katakana/Kanji độc lập
│   │   ├── kana.css        # Style cho trang Kana & Kanji
│   │   ├── Sentences.jsx   # Trang học cấu trúc câu N5–N1 độc lập
│   │   ├── sentences.css   # Style cho trang cấu trúc câu
│   │   ├── App.jsx         # Mã giao diện React (hiện đang bị thiếu phần cuối)
│   │   ├── App.css
│   │   └── vocabVisuals.js # Minh họa từ vựng
│   └── public/recovery/    # Bundle JS/CSS phục hồi tạm thời
├── docs/README.md          # Tài liệu này
├── init.sql                # Schema MySQL ban đầu
├── Dockerfile.backend      # Dockerfile backend ở thư mục gốc
└── docker-compose.yml      # Dịch vụ MySQL và backend
```

## 4. Trạng thái frontend hiện tại — cần đọc trước khi sửa

Frontend vẫn ở **chế độ phục hồi tạm thời** cho ứng dụng chính, nhưng đã có cổng đăng nhập:

- `frontend/src/App.jsx` hiện bị cắt giữa component `QuizGame`, chưa có phần kết thúc và `export default App`.
- `frontend/src/index.jsx` là entry hiện tại. Khi vào trang chính, entry kiểm tra token đã lưu trong `localStorage` (`jpnl_token`) bằng `GET /api/auth/me`; nếu chưa có hoặc token hết hạn, entry hiển thị form đăng nhập / đăng ký. Sau khi đăng nhập thành công, entry gắn thanh điều khiển phiên (tên người dùng, nút Đăng xuất, liên kết **🧩 Cấu trúc câu** tới `/sentences` và **🔤 Kana & Kanji** tới `/kana`) rồi nạp `frontend/public/recovery/index.js` + `index.css`.
- Bundle phục hồi dùng `fetch` thường; entry bọc `window.fetch` để tự thêm header `Authorization: Bearer <token>` cho mọi request `/api/*` (trừ `/api/auth/*`), và xóa token + tải lại trang nếu gặp `401`.
- Đường dẫn `/kana` (và `/kana/...`) được entry gắn trực tiếp component React `KanaKanji`; đường dẫn `/sentences` (hoặc `/grammar`, kể cả đường dẫn con) được gắn trực tiếp component React `Sentences`. Hai trang độc lập này tự gọi API bằng token trong `localStorage`; nếu chưa đăng nhập hoặc phiên hết hạn, trang hiển thị thẻ **“Bé cần đăng nhập”** kèm liên kết về trang chủ.
- Bundle trong `public/recovery/` là bản build cũ lấy từ `frontend/dist/`, chưa được biên dịch lại từ mã nguồn React hiện tại. Entry hiện tại không import `App.jsx`, vì vậy lệnh build có thể thành công dù `App.jsx` chưa được khôi phục.
- Không xóa thư mục `frontend/public/recovery/` hoặc đổi cách nạp app cho đến khi `App.jsx` được khôi phục/viết lại và xác nhận build + các luồng học hoạt động.
- Bundle phục hồi giúp giữ ứng dụng dùng được, nhưng chưa phải cấu trúc frontend chuẩn để tiếp tục phát triển lâu dài. Nên khôi phục `App.jsx` từ backup an toàn khi có điều kiện.

## 5. Chạy dự án ở môi trường phát triển

### Yêu cầu

- Python 3.12+
- Node.js và npm
- MySQL 8 (local hoặc Docker)

### 5.1 Khởi động MySQL bằng Docker

Tại thư mục gốc dự án:

```powershell
docker compose up -d db
```

Compose hiện khai báo MySQL ở cổng `3306`, database `jpnl`, user `jpnl_user` và mật khẩu phát triển `jpnlpass`. Cấu hình mặc định trong Python khi không đặt biến môi trường là `localhost` / `root` / `rootpass` / `jpnl`.

> Cấu hình hiện tại chỉ mount `init.sql`; chưa khai báo volume dữ liệu MySQL bền vững. Không dùng cho dữ liệu cần giữ lâu dài nếu chưa bổ sung volume/backup.

### 5.2 Chạy backend

Mở terminal thứ nhất tại thư mục gốc:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
$env:DB_HOST = "localhost"
$env:DB_USER = "jpnl_user"
$env:DB_PASSWORD = "jpnlpass"
$env:DB_NAME = "jpnl"
py app.py
```

Backend mặc định nghe tại `http://localhost:5000`. Khi khởi động, app gọi `ensure_schema()` và seed giáo trình; seed được thiết kế để có thể chạy lặp lại mà không xóa tiến độ hiện có.

### 5.3 Chạy frontend

Mở terminal thứ hai:

```powershell
cd frontend
npm install
npm run dev
```

Mở URL được Vite hiển thị (mặc định port `3000`). Vite đã cấu hình proxy `/api` về Flask tại port `5000`.

Trên PowerShell có thể cần gọi `npm.cmd` thay `npm` nếu Execution Policy chặn `npm.ps1`:

```powershell
npm.cmd install
npm.cmd run dev
```

### 5.4 Build frontend

```powershell
cd frontend
npm.cmd run build
```

Bản build nằm trong `frontend/dist/`. Backend phục vụ thư mục này khi truy cập qua Flask. Entry build hiện tại gồm cổng đăng nhập, bọc `fetch` với token, và hai trang độc lập `/kana`, `/sentences`. Lưu ý: build thành công ở trạng thái hiện tại **không chứng minh `App.jsx` đã được phục hồi**, vì ứng dụng chính vẫn dùng bundle phục hồi trong `frontend/public/recovery/`.

### 5.5 Chạy Docker Compose đầy đủ

`docker-compose.yml` hiện tham chiếu image `jpnl-backend:latest` nhưng chưa có mục `build:`. Vì vậy cần build image trước, từ thư mục gốc:

```powershell
docker build -f Dockerfile.backend -t jpnl-backend:latest ./backend
docker compose up -d
```

Frontend không có service riêng trong Compose hiện tại; Flask phục vụ `frontend/dist/`. Hãy chạy `npm.cmd run build` trước khi build/khởi động backend nếu cần cập nhật giao diện.

## 6. Tài khoản và phiên đăng nhập

Ứng dụng **yêu cầu đăng nhập** cho mọi API nghiệp vụ. Mỗi người học có tài khoản riêng và tiến độ được lưu theo `user_id` lấy từ phiên đăng nhập (không còn người dùng mặc định `user_id = 1`).

### Xác thực

- `POST /api/auth/register`: body `{"username", "password", "confirm_password", "display_name"?}`. Tên đăng nhập 3–30 ký tự, gồm chữ không dấu, số, dấu chấm hoặc gạch dưới (`[A-Za-z0-9_.]`); mật khẩu tối thiểu 6 ký tự; tên hiển thị tối đa 40 ký tự. Trả `201` kèm phiên đăng nhập.
- `POST /api/auth/login`: body `{"username", "password"}`. Trả `200` kèm phiên đăng nhập.
- `GET /api/auth/me`: trả thông tin người dùng của token hiện tại, hoặc `401`.
- `POST /api/auth/logout`: xóa phiên hiện tại.
- Dữ liệu trả về khi đăng nhập/đăng ký: `{"token", "expires_at", "user": {"id", "username", "display_name", "created_at"}}`.
- Mật khẩu được băm bằng Werkzeug (`generate_password_hash` / `check_password_hash`). Token phiên sinh ngẫu nhiên (`secrets.token_urlsafe(32)`), lưu trong bảng `user_sessions`, hết hạn sau 30 ngày.
- Frontend lưu token trong `localStorage` khóa `jpnl_token` và gửi kèm header `Authorization: Bearer <token>`.
- `before_request` trong `backend/app.py` chặn mọi đường dẫn `/api/*` (trừ `/api/auth/*`, và bỏ qua `OPTIONS`). Thiếu token, token sai hoặc hết hạn đều trả `401` với `{"error": "Bạn cần đăng nhập để tiếp tục."}`.
- Các kiểm tra quyền phải giữ nguyên ở backend; không tắt xác thực để né lỗi `401`.

## 7. API nghiệp vụ

Các route bên dưới (trừ nhóm `/api/auth/*`) đều yêu cầu header `Authorization: Bearer <token>`; nếu thiếu hoặc phiên hết hạn sẽ nhận `401`. Backend luôn dùng `user_id` của phiên hiện tại (`g.user["id"]`); client không tự truyền `user_id`.

| Method | Endpoint | Mục đích |
|---|---|---|
| `POST` | `/api/auth/register` | Đăng ký tài khoản mới và tạo phiên |
| `POST` | `/api/auth/login` | Đăng nhập và tạo phiên |
| `GET` | `/api/auth/me` | Kiểm tra phiên và lấy thông tin người dùng |
| `POST` | `/api/auth/logout` | Đăng xuất, xóa phiên hiện tại |
| `GET` | `/api/days` | Danh sách buổi học, số từ, kết quả quiz theo người dùng |
| `GET` | `/api/days/<day_number>` | Chi tiết bài học, mẫu câu và từ vựng |
| `GET` | `/api/vocab` | Danh sách từ; hỗ trợ `page`, `per_page`, `day` |
| `GET` / `POST` | `/api/progress` | Đọc/cập nhật trạng thái đã nhớ của từ vựng |
| `POST` | `/api/score/vocab` | Đánh dấu từ đã nhớ và cộng điểm lần đầu |
| `GET` | `/api/quiz/<day_number>` | Tạo bộ câu hỏi cho buổi học |
| `POST` | `/api/quiz/submit` | Lưu kết quả quiz và tính điểm |
| `GET` | `/api/quiz/results` | Lịch sử quiz của người dùng |
| `GET` | `/api/bosses` | Danh sách Boss và thành tích cá nhân |
| `GET` | `/api/boss/<boss_number>` | Chi tiết Boss và câu hỏi |
| `POST` | `/api/boss/submit` | Lưu kết quả trận Boss, tính thắng/thua và điểm |
| `POST` | `/api/score/game` | Ghi nhận điểm trò chơi từ vựng (có giới hạn/ngày) |
| `GET` | `/api/roleplay` | Danh sách kịch bản nhập vai |
| `GET` | `/api/roleplay/<day_number>` | Chi tiết kịch bản và các lượt hội thoại |
| `POST` | `/api/score/roleplay` | Ghi nhận hoàn thành kịch bản nhập vai và tính điểm |
| `GET` | `/api/score` | Tổng điểm, cấp độ, huy hiệu, phân rã theo hạng mục, lịch sử gần đây |
| `GET` | `/api/kana` | Dữ liệu Hiragana và Katakana theo nhóm |
| `GET` | `/api/kanji` | 100 chữ Kanji N5 theo 10 nhóm chủ đề |
| `GET` / `POST` | `/api/kana/progress` | Đọc/cập nhật trạng thái đã nhớ của chữ Kana/Kanji và cộng điểm |
| `GET` | `/api/sentences` | 200 mẫu câu N5–N1 theo cấp độ, nhóm và trạng thái đã nhớ |
| `GET` / `POST` | `/api/sentences/progress` | Đọc/cập nhật trạng thái đã nhớ của mẫu câu và cộng điểm |

Các API ghi nhận điểm đều tính điểm ở phía server; xem mục 11 để biết luật điểm và huy hiệu.

## 8. Học Kana & Kanji

Trang `/kana` là một trang React độc lập (`frontend/src/KanaKanji.jsx`, style trong `frontend/src/kana.css`) được gắn từ `frontend/src/index.jsx` khi đường dẫn là `/kana` hoặc `/kana/...`. Trang yêu cầu đăng nhập: nếu chưa có token hoặc phiên hết hạn, trang hiển thị thẻ **“Bé cần đăng nhập”**; tiến độ được lưu theo tài khoản đang đăng nhập.

Nội dung học (dữ liệu trong `backend/kana.py`):

- **Hiragana** và **Katakana**: mỗi bảng gồm 46 chữ cơ bản (seion) và 25 chữ ghép dakuon/handakuten (tổng 71 chữ/bảng, 142 chữ), chia nhóm theo hàng âm (あ行, カ行, …).
- **Kanji N5**: 100 chữ Hán tự chia thành 10 nhóm theo chủ đề (Số đếm, Thời gian & thời tiết, Trường học & chữ nghĩa, Động từ thường dùng, Tính từ, Màu sắc & nơi chốn, …). Mỗi chữ có nghĩa tiếng Việt, âm On, âm Kun, số nét và từ ví dụ.

Ba chế độ học:

1. **Thẻ học**: thẻ hiển thị chữ lớn; nhấn để lật xem cách đọc (Kana) hoặc nghĩa, âm On/Kun, số nét và từ ví dụ (Kanji). Có nút xáo trộn, chuyển thẻ bằng nút hoặc phím mũi tên trái/phải.
2. **Bảng chữ**: xem toàn bộ chữ theo nhóm; bấm vào chữ để phát âm, bấm nút `+`/`✓` để đánh dấu đã nhớ.
3. **Luyện tập**: mỗi lượt 10 câu trắc nghiệm ngẫu nhiên (Kana: chọn cách đọc; Kanji: chọn nghĩa), có phản hồi đúng/sai, nút đánh dấu chữ đã nhớ, xếp sao và làm lại cuối lượt.

Lưu tiến độ:

- Khóa tiến độ có dạng `hiragana:<chữ>`, `katakana:<chữ>`, `kanji:<chữ>` (ví dụ `hiragana:あ`, `kanji:日`). Cột `kana_progress.item_key` dùng collation `utf8mb4_bin` để phân biệt các chữ có dấu như `は`/`ば` hoặc `ハ`/`パ`.
- Phát âm dùng `speechSynthesis` của trình duyệt với giọng `ja-JP`; nếu trình duyệt không hỗ trợ thì bỏ qua.
- Mỗi chữ đánh dấu “Đã nhớ” lần đầu được cộng `+2` điểm kinh nghiệm (`kind = "kana"`, `ref = "kana:" + hex(item_key)` để tránh trùng khóa ở collation không phân biệt dấu). Bỏ đánh dấu hoặc học lại không trừ điểm và không cộng thêm.

### Endpoint Kana & Kanji

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/kana` | Trả `scripts.hiragana`, `scripts.katakana` (nhóm, chữ, romaji) và tổng số chữ |
| `GET` | `/api/kanji` | Trả 10 nhóm Kanji N5, mỗi chữ gồm `char`, `meaning`, `on`, `kun`, `strokes`, `example` |
| `GET` | `/api/kana/progress` | Trả danh sách khóa chữ người dùng đã đánh dấu đã nhớ (`learned`) |
| `POST` | `/api/kana/progress` | Cập nhật một chữ; body `{"key": "hiragana:あ", "learned": true}`; trả `status`, `key`, `learned`, `points_awarded`, `total_points`, `level` |

Ví dụ:

```http
POST /api/kana/progress
Authorization: Bearer <token>
Content-Type: application/json

{"key": "kanji:日", "learned": true}
```

Khóa không hợp lệ trả `404`. Bảng `kana_progress` được tạo tự động khi backend khởi động qua `ensure_schema()`; cần khởi động lại backend nếu vừa cập nhật schema.

## 9. Học cấu trúc câu / ngữ pháp N5 → N1

Trang `/sentences` (và đường dẫn tương đương `/grammar`, kể cả đường dẫn con) là trang React độc lập (`frontend/src/Sentences.jsx`, style trong `frontend/src/sentences.css`) được gắn từ `frontend/src/index.jsx`. Trang yêu cầu đăng nhập; nếu chưa có token hoặc phiên hết hạn, trang hiển thị thẻ **“Bé cần đăng nhập”** kèm liên kết về trang chủ.

Nội dung học (lưu trong database, các bảng `sentence_levels`, `sentence_groups`, `sentence_patterns`; `backend/sentences.py` chỉ đọc dữ liệu từ DB):

- 5 cấp độ JLPT: **N5, N4, N3, N2, N1**. Mỗi cấp độ có 40 mẫu câu (tổng 200), chia thành 10 nhóm theo chủ đề ngữ pháp, mỗi nhóm 4 mẫu.
- Mỗi cấp độ có tên, mô tả, ghi chú phạm vi thi JLPT (`exam_note`) và biểu tượng riêng.
- Mỗi mẫu câu gồm: `key` (`n5:01` … `n1:40`), `level`, `group`, `pattern` (mẫu câu), `meaning` (nghĩa tiếng Việt), `formation` (cấu tạo), `usage` (cách dùng), `example_jp`, `example_reading`, `example_meaning`.
- Nội dung N5 bám sát phạm vi JLPT N5 (câu danh từ, trợ từ cơ bản, thể ます, tính từ, mong muốn, tồn tại, so sánh, lời mời); N4–N1 mở rộng theo syllabus ngữ pháp JLPT tương ứng.
- Quản lý nội dung trực tiếp trong DB: sửa `sentence_patterns` (hoặc `sentence_levels` / `sentence_groups`) là `/api/sentences` cập nhật ngay, không cần sửa code hay build lại frontend. Khi bảng `sentence_patterns` còn trống, backend nạp snapshot `backend/sentence_seed.json`; sau khi có dữ liệu thì không ghi đè các chỉnh sửa trong DB.

Ba chế độ học:

1. **Thẻ học**: thẻ hiển thị mẫu câu lớn; nhấn để lật xem nghĩa, cấu tạo, cách dùng và ví dụ (JP + cách đọc + nghĩa). Có nút xáo trộn, nghe ví dụ, chuyển thẻ bằng nút hoặc phím mũi tên trái/phải và đánh dấu đã nhớ.
2. **Danh sách**: xem toàn bộ mẫu câu theo nhóm, kèm mẹo ghi nhớ (`tip`), ví dụ và nút đánh dấu đã nhớ cho từng mẫu.
3. **Luyện tập**: mỗi lượt 10 câu trắc nghiệm ngẫu nhiên trong cấp độ đang chọn, gồm 3 dạng: chọn nghĩa của mẫu câu, chọn mẫu câu theo nghĩa, chọn mẫu câu dùng trong câu ví dụ. Có phản hồi đúng/sai kèm giải thích, nút đánh dấu đã nhớ, xếp sao và làm lại cuối lượt.

Lưu tiến độ và điểm:

- Khóa tiến độ dạng `n5:01` … `n1:40`, lưu trong bảng `sentence_progress` (`user_id`, `item_key`, `learned`, `updated_at`; `item_key` dùng `utf8mb4_bin`; khóa duy nhất `(user_id, item_key)`).
- Mỗi mẫu câu đánh dấu “Đã nhớ” lần đầu được cộng `+2` điểm kinh nghiệm (`kind = "sentence"`, `ref = "sentence:" + key`). Bỏ đánh dấu hoặc học lại không trừ điểm và không cộng thêm; khóa không hợp lệ trả `404`.
- Điểm cấu trúc câu xuất hiện trong `/api/score` ở hạng mục **Học cấu trúc câu** (`sentence`), cùng ba huy hiệu: `sentence_25` (nhớ 25 mẫu), `sentence_100` (nhớ 100 mẫu) và `sentence_200` (nhớ toàn bộ 200 mẫu).
- Trang chính (bundle phục hồi) có liên kết **🧩 Cấu trúc câu** trên thanh điều khiển phiên để mở `/sentences`.

### Endpoint cấu trúc câu

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/sentences` | Trả `levels` (5 cấp độ, nhóm, mẫu câu kèm `learned`), `counts`, `total`, `learned` |
| `GET` | `/api/sentences/progress` | Trả danh sách khóa mẫu câu người dùng đã đánh dấu đã nhớ (`learned`) |
| `POST` | `/api/sentences/progress` | Cập nhật một mẫu câu; body `{"key": "n5:01", "learned": true}`; trả `status`, `key`, `learned`, `points_awarded`, `total_points`, `level` |

Ví dụ:

```http
POST /api/sentences/progress
Authorization: Bearer <token>
Content-Type: application/json

{"key": "n5:01", "learned": true}
```

## 10. Cơ sở dữ liệu và seed

Các bảng chính (schema được tạo/cập nhật trong `backend/seed.py`; `init.sql` là schema khởi tạo ban đầu):

- `users`: tài khoản người dùng (`username`, `password_hash`, `display_name`, `created_at`).
- `user_sessions`: phiên đăng nhập (`user_id`, `token`, `created_at`, `expires_at`).
- `score_events`: sổ điểm kinh nghiệm dạng append-only (`user_id`, `kind`, `ref`, `points`, `label`, `meta`, `created_at`; duy nhất `(user_id, kind, ref)` để chống cộng trùng).
- `lessons`: tiêu đề, mẫu câu, giải thích và ví dụ theo ngày.
- `vocab`: từ tiếng Nhật, cách đọc, nghĩa, chủ đề và ngày học.
- `progress`: trạng thái đã nhớ của từng từ theo từng user.
- `kana_progress`: trạng thái đã nhớ của từng chữ Kana/Kanji theo user (`item_key` dùng collation `utf8mb4_bin`, `learned`, `updated_at`, khóa duy nhất theo `(user_id, item_key)`).
- `sentence_levels`, `sentence_groups`, `sentence_patterns`: dữ liệu cấu trúc câu N5–N1 (cấp độ, nhóm và 200 mẫu câu) để quản lý trực tiếp trong DB; `item_key` trong `sentence_patterns` dùng collation `utf8mb4_bin`.
- `sentence_progress`: trạng thái đã nhớ của từng mẫu câu N5–N1 theo user (`item_key` dùng collation `utf8mb4_bin`, `learned`, `updated_at`, khóa duy nhất theo `(user_id, item_key)`).
- `quiz_results`, `boss_results`: kết quả hoạt động theo user.

Dữ liệu giáo trình được định nghĩa chủ yếu trong `backend/curriculum.py` và `backend/curriculum_n5.py`, sau đó nạp bởi `backend/seed.py`. Không cần nhập thủ công 750 từ vào `init.sql`. Dữ liệu Kana và Kanji nằm trong `backend/kana.py` (không seed vào DB, chỉ có bảng tiến độ tương ứng). Dữ liệu 200 mẫu câu N5–N1 được lưu trong database ở ba bảng `sentence_levels`, `sentence_groups`, `sentence_patterns`; `backend/seed.py` chỉ nạp snapshot `backend/sentence_seed.json` một lần khi các bảng này đang trống, sau đó DB là nguồn dữ liệu chính.

## 11. Điểm kinh nghiệm, cấp độ và huy hiệu

Hệ thống điểm được tính ở phía server trong `backend/scoring.py` và ghi vào bảng `score_events` (append-only). Mỗi lần cộng điểm có `kind` và `ref`; nhờ khóa duy nhất `(user_id, kind, ref)` mà hành động một lần (ví dụ đánh dấu đã nhớ một chữ/mẫu câu) không thể cộng điểm lặp lại.

Các hạng mục điểm (`CATEGORIES`):

| `kind` | Hạng mục | Quy tắc chính |
|---|---|---|
| `vocab` | Học từ vựng | +2 điểm/từ đánh dấu “Đã nhớ” lần đầu |
| `kana` | Học Kana & Kanji | +2 điểm/chữ Hiragana, Katakana hoặc Kanji đánh dấu lần đầu |
| `sentence` | Học cấu trúc câu | +2 điểm/mẫu câu N5–N1 đánh dấu lần đầu |
| `quiz` | Bài kiểm tra | +10 điểm/câu đúng, +20 điểm thưởng hoàn hảo, +20 điểm lần đầu hoàn thành bài mỗi ngày |
| `boss` | Đấu Boss | +10 điểm/câu đúng, thưởng thắng Boss và thưởng 3 sao/lần đầu hạ gục |
| `game` | Trò chơi từ vựng | Điểm theo chế độ chơi, tối đa 300 điểm/ngày |
| `roleplay` | Nhập vai | Điểm theo số sao, +30 điểm lần đầu hoàn thành mỗi kịch bản |

- `GET /api/score` trả tổng điểm, cấp độ hiện tại và tiến độ tới cấp kế tiếp, phân rã điểm/count theo 7 hạng mục, danh sách huy hiệu, lịch sử 20 sự kiện gần nhất và chuỗi ngày học.
- Huy hiệu gồm: bước đầu tiên, từ vựng (50/300 từ), bảng chữ Hiragana/Katakana, 50 chữ Kanji, **Thợ ghép câu** (`sentence_25`), **Kiến trúc sư câu** (`sentence_100`), **Bậc thầy cấu trúc câu** (`sentence_200`), quiz, Boss, trò chơi, nhập vai và chuỗi ngày học.
- Điểm trò chơi có giới hạn 300 điểm/ngày; các hiệu chỉnh điểm khác đều diễn ra trên server, client không thể tự khai báo điểm.

## 12. Các file thường cần sửa

| Việc cần làm | File/thư mục |
|---|---|
| Thêm/cập nhật API, xác thực | `backend/app.py`, `backend/auth.py` |
| Luật điểm, cấp độ, huy hiệu | `backend/scoring.py` |
| Nội dung giáo trình | `backend/curriculum.py`, `backend/curriculum_n5.py` |
| Dữ liệu Kana / Kanji N5 | `backend/kana.py` |
| Dữ liệu cấu trúc câu N5–N1 | Bảng DB `sentence_levels`, `sentence_groups`, `sentence_patterns` (helper đọc: `backend/sentences.py`; snapshot bootstrap: `backend/sentence_seed.json`) |
| Boss / nhập vai | `backend/bosses.py`, `backend/roleplay.py` |
| Schema khởi tạo | `init.sql` và logic nâng cấp trong `backend/seed.py` |
| Giao diện React chuẩn | `frontend/src/App.jsx`, `frontend/src/App.css` (sau khi khôi phục `App.jsx`) |
| Trang Kana & Kanji | `frontend/src/KanaKanji.jsx`, `frontend/src/kana.css` |
| Trang cấu trúc câu | `frontend/src/Sentences.jsx`, `frontend/src/sentences.css` |
| Entry, cổng đăng nhập và proxy Vite | `frontend/src/index.jsx`, `frontend/vite.config.js` |
| Hình minh họa từ | `frontend/src/vocabVisuals.js` |

## 13. Ghi chú triển khai và bảo mật

- Thay các mật khẩu mặc định trong Compose trước khi triển khai thật; không commit secrets.
- Bật HTTPS khi triển khai công khai và cấu hình CORS theo domain cụ thể thay vì cho phép rộng.
- Thiết lập volume/backup MySQL trước khi lưu dữ liệu học thật.
- Dùng migration có kiểm soát khi thay đổi schema; không dựa vào việc xóa volume để cập nhật dữ liệu.
- Mọi API nghiệp vụ đều yêu cầu `Authorization: Bearer <token>`; khi gặp `401`, hãy đăng nhập lại hoặc kiểm tra token/phiên trong `localStorage` (`jpnl_token`), không tắt `protect_api()` trong `backend/app.py`.
- Trước khi phát hành frontend production, khôi phục mã nguồn React đầy đủ và thay bundle tạm `public/recovery/` bằng bản build từ source đã được kiểm chứng.

## 14. Kiểm thử (shift-left)

- Test được đặt ngay trong repo tại `backend/tests/` và chạy bằng thư viện chuẩn `unittest`:
  ```bash
  python -m unittest discover -s backend/tests -v
  ```
- `test_sentence_seed.py`: kiểm tra nhanh snapshot `backend/sentence_seed.json` không cần DB (5 cấp, 10 nhóm/cấp, 40 mẫu/cấp, khóa liên tục `n5:01`…`n1:40`, không trùng mẫu, không thiếu trường).
- `test_sentences_api.py`: kiểm tra API cấu trúc câu trên DB thật (bắt buộc đăng nhập, payload 200 mẫu, tiến độ/điểm/huy hiệu, và xác nhận dữ liệu lấy từ DB: thêm dòng thử vào `sentence_patterns` là API thấy ngay, seed không ghi đè).
- `test_kana_api.py`: kiểm tra API Kana/Kanji và tiến độ.
- Workflow CI `.github/workflows/backend-tests.yml` tự chạy toàn bộ test trên mỗi lần push/pull request với MySQL 8 tạm.
