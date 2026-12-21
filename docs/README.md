# Tài liệu dự án JPNL

> Tài liệu tổng quan dự án **JPNL – Bé học tiếng Nhật N5**. Nội dung được đối chiếu với mã nguồn hiện tại trong `backend/`, `frontend/`, `init.sql` và `docker-compose.yml`. `README.md` ở thư mục gốc còn một số hướng dẫn cũ; dùng tài liệu này làm mô tả trạng thái hiện tại.

## 1. Mục đích

JPNL là ứng dụng web giúp người mới học tiếng Nhật N5 theo lộ trình 25 buổi. Mỗi buổi có từ vựng, mẫu ngữ pháp/câu, bài kiểm tra và hoạt động luyện tập. Tiến độ, kết quả và điểm kinh nghiệm được lưu theo tài khoản.

### Chức năng chính

- Lộ trình 25 buổi, dự kiến 30 từ vựng và một mẫu câu mỗi buổi (750 từ tổng cộng).
- Thẻ từ vựng và hình minh họa emoji; trạng thái ghi nhớ và tiến độ theo ngày.
- Quiz theo buổi, lịch sử kết quả và điểm kinh nghiệm.
- Năm trận Boss theo từng chặng 5 buổi.
- Trò chơi từ vựng, hoạt động nhập vai và hệ thống cấp độ/huy hiệu.
- Đăng ký, đăng nhập, phiên đăng nhập 30 ngày; dữ liệu học được phân tách theo tài khoản.

## 2. Công nghệ và kiến trúc

| Thành phần | Công nghệ | Vai trò |
|---|---|---|
| Frontend | React 18, Vite, CSS | Giao diện học tập và gọi REST API |
| Backend | Python 3.12, Flask | REST API, xác thực, chấm điểm, phục vụ bản frontend build |
| Cơ sở dữ liệu | MySQL 8, PyMySQL | Tài khoản, giáo trình, tiến độ, kết quả, điểm |
| Triển khai | Docker Compose | MySQL và backend; Vite chạy riêng khi phát triển |

Luồng chuẩn: trình duyệt → frontend → `/api/*` → Flask → MySQL. Khi chạy Vite, proxy trong `frontend/vite.config.js` chuyển `/api` sang `http://localhost:5000`. Khi chạy bản build, Flask phục vụ nội dung trong `frontend/dist/`.

## 3. Cấu trúc thư mục

```text
JPNL/
├── backend/
│   ├── app.py              # Flask app, API routes, auth gate, static serving
│   ├── auth.py             # Kiểm tra tài khoản, hash mật khẩu, quản lý token
│   ├── seed.py             # Kết nối DB, tạo/cập nhật schema và seed dữ liệu
│   ├── curriculum.py       # Giáo trình và từ vựng
│   ├── curriculum_n5.py    # Dữ liệu giáo trình N5 bổ sung
│   ├── bosses.py           # Cấu hình Boss
│   ├── roleplay.py         # Kịch bản nhập vai
│   ├── scoring.py          # Quy tắc điểm, cấp độ và huy hiệu
│   └── requirements.txt    # Thư viện Python
├── frontend/
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   ├── src/
│   │   ├── index.jsx       # Entry hiện tại; cổng đăng nhập và nạp app phục hồi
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

Frontend đang ở **chế độ phục hồi tạm thời**:

- `frontend/src/App.jsx` hiện bị cắt giữa component `QuizGame`, chưa có phần kết thúc và `export default App`.
- `frontend/src/index.jsx` hiện hiển thị cổng đăng nhập/đăng ký độc lập; sau khi xác thực, nó nạp `frontend/public/recovery/index.js` và `index.css`. Khi đã đăng nhập, thanh điều khiển hiển thị tên tài khoản và nút đăng xuất.
- Entry gắn Bearer token vào request `/api/*`, kiểm tra token với `/api/auth/me` khi tải trang và xóa phiên phía server qua `/api/auth/logout` khi đăng xuất.
- Bundle trong `public/recovery/` là bản build cũ lấy từ `frontend/dist/`, chưa được biên dịch lại từ mã nguồn React hiện tại. Entry hiện tại không import `App.jsx`, vì vậy lệnh build có thể thành công dù `App.jsx` chưa được khôi phục.
- Không xóa thư mục `frontend/public/recovery/` hoặc đổi cách nạp app cho đến khi `App.jsx` được khôi phục/viết lại và xác nhận build + các luồng học hoạt động.
- Bundle phục hồi giúp giữ ứng dụng dùng được, nhưng chưa phải cấu trúc frontend chuẩn để tiếp tục phát triển lâu dài. Nên khôi phục `App.jsx` từ backup an toàn rồi đưa đăng nhập về luồng React chính.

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

Bản build nằm trong `frontend/dist/`. Backend phục vụ thư mục này khi truy cập qua Flask. Lưu ý: build thành công ở trạng thái hiện tại **không chứng minh `App.jsx` đã được phục hồi**, vì entry hiện tại dùng bundle phục hồi.

### 5.5 Chạy Docker Compose đầy đủ

`docker-compose.yml` hiện tham chiếu image `jpnl-backend:latest` nhưng chưa có mục `build:`. Vì vậy cần build image trước, từ thư mục gốc:

```powershell
docker build -f Dockerfile.backend -t jpnl-backend:latest ./backend
docker compose up -d
```

Frontend không có service riêng trong Compose hiện tại; Flask phục vụ `frontend/dist/`. Hãy chạy `npm.cmd run build` trước khi build/khởi động backend nếu cần cập nhật giao diện.

## 6. Xác thực và phiên đăng nhập

### Quy tắc

- Tất cả route `/api/*` yêu cầu đăng nhập, ngoại trừ `/api/auth/*` và request `OPTIONS`.
- Token được gửi qua header `Authorization: Bearer <token>`.
- Token ngẫu nhiên được lưu trong bảng `user_sessions`, hết hạn sau 30 ngày.
- Frontend lưu token trong `localStorage` với khóa `jpnl_token`.
- API được gọi không có token hợp lệ trả `401` cùng thông báo cần đăng nhập. Đây là phản hồi xác thực, không phải lỗi dữ liệu lộ trình.

### Endpoint xác thực

| Method | Endpoint | Mô tả |
|---|---|---|
| `POST` | `/api/auth/register` | Tạo tài khoản; nhận `username`, `password`, `confirm_password`, tùy chọn `display_name` |
| `POST` | `/api/auth/login` | Đăng nhập bằng username/password |
| `GET` | `/api/auth/me` | Kiểm tra token và trả thông tin tài khoản; dùng header Bearer |
| `POST` | `/api/auth/logout` | Xóa phiên hiện tại; dùng header Bearer |

Đăng ký và đăng nhập trả về `token`, `expires_at` và `user`. Username dài 3–30 ký tự (`A-Z`, `a-z`, số, dấu chấm, gạch dưới); mật khẩu 6–128 ký tự.

Ví dụ gọi endpoint được bảo vệ:

```http
GET /api/days
Authorization: Bearer <token>
```

## 7. API nghiệp vụ

Các route bên dưới (trừ auth) yêu cầu Bearer token.

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/api/days` | Danh sách buổi học, số từ, kết quả quiz theo người dùng |
| `GET` | `/api/days/<day_number>` | Chi tiết bài học, mẫu câu và từ vựng |
| `GET` | `/api/vocab` | Danh sách từ; hỗ trợ `page`, `per_page`, `day` |
| `GET` / `POST` | `/api/progress` | Đọc/cập nhật trạng thái đã nhớ theo tài khoản |
| `GET` | `/api/quiz/<day_number>` | Tạo bộ câu hỏi cho buổi học |
| `POST` | `/api/quiz/submit` | Lưu kết quả quiz và tính điểm |
| `GET` | `/api/quiz/results` | Lịch sử quiz của tài khoản hiện tại |
| `GET` | `/api/bosses` | Danh sách Boss và thành tích cá nhân |
| `GET` | `/api/boss/<boss_number>` | Chi tiết Boss và câu hỏi |
| `POST` | `/api/boss/submit` | Lưu kết quả trận Boss, tính thắng/thua và điểm |
| `GET` | `/api/score` | Tổng quan điểm, cấp độ và quy tắc điểm |
| `POST` | `/api/score/vocab` | Ghi nhận điểm học từ vựng |
| `POST` | `/api/score/game` | Ghi nhận điểm mini-game |
| `POST` | `/api/score/roleplay` | Ghi nhận hoàn thành nhập vai |
| `GET` | `/api/roleplay` | Danh sách kịch bản nhập vai |
| `GET` | `/api/roleplay/<day_number>` | Chi tiết kịch bản và các lượt hội thoại |

Các thao tác ghi kết quả sử dụng user ID từ token ở backend, không nên nhận user ID do client tự khai báo làm nguồn xác thực.

## 8. Cơ sở dữ liệu và seed

Các bảng chính (schema được tạo/cập nhật trong `backend/seed.py`; `init.sql` là schema khởi tạo ban đầu):

- `users`: tài khoản, hash mật khẩu và tên hiển thị.
- `user_sessions`: token phiên và thời gian hết hạn.
- `lessons`: tiêu đề, mẫu câu, giải thích và ví dụ theo ngày.
- `vocab`: từ tiếng Nhật, cách đọc, nghĩa, chủ đề và ngày học.
- `progress`: trạng thái đã nhớ của từng từ theo từng user.
- `quiz_results`, `boss_results`: kết quả hoạt động theo user.
- `score_events`: sổ cái điểm; điểm được tính phía server và các thưởng một lần được chống cộng lặp bằng khóa tham chiếu.

Dữ liệu giáo trình được định nghĩa chủ yếu trong `backend/curriculum.py` và `backend/curriculum_n5.py`, sau đó nạp bởi `backend/seed.py`. Không cần nhập thủ công 750 từ vào `init.sql`.

## 9. Điểm kinh nghiệm

Quy tắc nằm trong `backend/scoring.py`; browser không được tự quyết định tổng điểm. Các loại điểm gồm học từ vựng, quiz, Boss, mini-game và nhập vai. Một số mức đang định nghĩa trong mã:

- Từ vựng: 2 điểm cho lần đầu đánh dấu đã nhớ.
- Quiz: 10 điểm mỗi câu đúng, thưởng hoàn hảo và thưởng lần đầu theo ngày.
- Boss: 10 điểm mỗi câu đúng, thưởng thắng, lần đầu thắng và trận 3 sao.
- Mini-game: có giới hạn tổng 300 điểm game/ngày.
- Nhập vai: điểm hoàn thành và thưởng lần đầu.

Điều chỉnh con số tại `backend/scoring.py`; cập nhật các kiểm thử nếu bổ sung kiểm thử tự động.

## 10. Các file thường cần sửa

| Việc cần làm | File/thư mục |
|---|---|
| Thêm/cập nhật API | `backend/app.py` |
| Quy tắc đăng ký/token | `backend/auth.py` |
| Nội dung giáo trình | `backend/curriculum.py`, `backend/curriculum_n5.py` |
| Boss / nhập vai / điểm | `backend/bosses.py`, `backend/roleplay.py`, `backend/scoring.py` |
| Schema khởi tạo | `init.sql` và logic nâng cấp trong `backend/seed.py` |
| Giao diện React chuẩn | `frontend/src/App.jsx`, `frontend/src/App.css` (sau khi khôi phục `App.jsx`) |
| Entry và proxy Vite | `frontend/src/index.jsx`, `frontend/vite.config.js` |
| Hình minh họa từ | `frontend/src/vocabVisuals.js` |

## 11. Ghi chú triển khai và bảo mật

- Thay các mật khẩu mặc định trong Compose trước khi triển khai thật; không commit secrets.
- Bật HTTPS khi triển khai công khai và cấu hình CORS theo domain cụ thể thay vì cho phép rộng.
- Thiết lập volume/backup MySQL trước khi lưu dữ liệu học thật.
- Dùng migration có kiểm soát khi thay đổi schema; không dựa vào việc xóa volume để cập nhật dữ liệu.
- Không tắt `protect_api()` để xử lý `401`; hãy kiểm tra đăng nhập, token và header Bearer.
- Trước khi phát hành frontend production, khôi phục mã nguồn React đầy đủ và thay bundle tạm `public/recovery/` bằng bản build từ source đã được kiểm chứng.
