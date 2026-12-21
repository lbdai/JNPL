# JPNL – Japanese N5 Learning App

A full‑stack web application for learning Japanese at the N5 level (beginner).  
The app follows a **1‑hour‑per‑day** study plan, starting with Module 1: Hiragana + basic vocabulary for self‑introduction.

---

## 📖 Project Overview

- **Goal**: Help beginners complete JLPT N5 (basic grammar, ~100 kanji, 800 vocab) in 3–6 months with 1 hour daily.
- **Current Module**: Hiragana (46 characters) + 30 core vocabulary words (greetings, personal pronouns, countries, animals, colors, house items, time).
- **Features per 60‑min session**:
  1. Review previous material (5 min)
  2. Learn new kana/word with audio & illustration (10 min)
  3. Interactive exercises: matching, sentence building, fill‑in‑the‑blanks (15 min)
  4. Listening & reading short dialogues (10 min)
  5. Kanji/word drill + SRS review (10 min)
  6. Quick quiz + progress badge (10 min)

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React (Vite), HTML5, CSS3 |
| **Backend** | Python Flask (REST API) |
| **Database** | MySQL 8.0 |
| **Containerisation** | Docker + Docker‑Compose |
| **Audio** | Web Speech API (record & compare – future) |
| **SRS** | Custom spaced‑repetition logic (progress table) |

---

## 📁 Folder Structure

```
D:\Project\JPNL\
├── docker-compose.yml   # 3 services: db, backend, (optional frontend)
├── init.sql             # MySQL schema + sample Module 1 vocab
├── backend/
│   ├── app.py           # Flask API
│   └── requirements.txt # pip packages
└── frontend/
    ├── package.json     # Vite + React
    └── src/
        ├── index.jsx    # entry point
        └── App.jsx      # main UI
```

---

## ▶️ Quick Start (Docker)

### 1. Prerequisites
- [Docker](https://www.docker.com/products/docker-desktop/) installed & running
- [Docker Compose](https://docs.docker.com/compose/) (included with Docker Desktop)

### 2. Clone / Download
```bash
git clone https://github.com/your-username/jpnl-app.git   # or download the zip
cd jpnl-app
```

### 3. Build & Launch
```bash
docker-compose up --build
```
This command does:
- **db**: Starts MySQL, runs `init.sql` to create tables + insert 10 sample vocab.
- **backend**: Builds the Flask app, connects to MySQL, runs on `http://localhost:5000`.
- **frontend** (optional): If you uncomment the `frontend` service in `docker-compose.yml`, it runs on `http://localhost:3000`.

### 4. Open the App
- **Combined mode** (Flask serves React): Open `http://localhost:5000`
- **Separate mode** (if frontend container is enabled): Open `http://localhost:3000`

You’ll see the Module 1 dashboard. Enter a **User ID** (number) and start marking words as “Learned”. Progress is saved to MySQL.

---

## 🐳 Services Details

| Service | Port | Description |
|---------|------|-------------|
| **db** | 3306 | MySQL 8.0 – persistent volume `db_data`. Root password: `rootpass`, DB `jpnl`, user `jpnl_user` / password `jpnlpass`. |
| **backend** | 5000 | Flask API with CORS. Endpoints: `/api/vocab`, `/api/progress` (GET/POST). Also serves the compiled React `dist/` as static files. |
| **frontend** *(optional)* | 3000 | Vite development server (React HMR). Set `VITE_API_URL` env var to point at the backend. |

### Docker Compose Snippet
```yaml
services:
  db:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: rootpass
      MYSQL_DATABASE: jpnl
      MYSQL_USER: jpnl_user
      MYSQL_PASSWORD: jpnlpass
    volumes:
      - ./init.sql:/docker-entrypoint-initdb.d/init.sql:ro
    ports: ["3306:3306"]
    health_check:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
      interval: 10s
      timeout: 5s
      retries: 5

  backend:
    build: ./backend
    environment:
      DB_HOST: db
      DB_USER: jpnl_user
      DB_PASSWORD: jpnlpass
      DB_NAME: jpnl
      PORT: 5000
    depends_on:
      db:
        condition: service_healthy
    ports: ["5000:5000"]

  # Uncomment to run React separately:
  # frontend:
  #   build: ./frontend
  #   ports: ["3000:3000"]
  #   environment:
  #     VITE_API_URL: http://backend:5000
```

---

## 🖼️ Picture Vocabulary (per-session page)

Each day's vocabulary page is an illustrated study page:

- A big **flashcard deck** with a large picture for every word, Japanese, romaji, Vietnamese meaning, example audio, prev/next, shuffle and a hide-meaning self-check mode.
- A **picture grid** of all 30 words: each card shows its illustration, word, reading and meaning (tap to reveal/hide), a pronouncing button and a “Bé đã nhớ” marker.
- “Bé đã nhớ” progress is saved per session in `localStorage` (`jpnl_learned_d<day>`) with a progress bar and filters (Tất cả / Chưa nhớ / Đã nhớ).
- All 750 words have their own curated emoji illustration (`frontend/src/vocabVisuals.js`), with the first emoji as the main picture and an optional smaller accent emoji for context.

---

## 🗺️ Learning Journey & Boss Battles

The home page is an interactive **roadmap path** of 25 sessions (N5: 750 words, 1 sentence pattern per session).
Every 5 sessions the road passes a **Boss station** (Mèo Ma after Buổi 5, Thần Sấm after Buổi 10, Rồng Nước after Buổi 15, Quỷ Gió after Buổi 20, Đại Quỷ Vương after Buổi 25).

- Each boss battle (10 questions, 2 words per session from its 5-session leg) has 80 HP and deals 10 damage per correct answer, so **8 correct answers** are needed to win.
- The learner has **3 hearts**; 3 wrong answers (or failing to drain the boss HP within 10 questions) ends the battle in defeat.
- Answers are locked on the first choice and reveal instant feedback; results are stored in `boss_results` and beating a boss turns its station green on the road.
- The **7 ngày / 25 ngày** toggle (`localStorage: jpnl_range`) also filters bosses: the 7-day plan only includes the first boss (after Buổi 5).

### Boss API

| Endpoint | Description |
|----------|-------------|
| `GET /api/bosses` | List all 5 bosses with the user's best score, attempts and `beaten` flag. |
| `GET /api/boss/<number>` | Boss info + 10 generated questions (4 options each) and the user's best result. |
| `POST /api/boss/submit` | Body `{user_id, boss_number, score, total}`; the server computes `won` from the boss requirement and returns `best_score`, `beaten`, `new_record`, `first_win`. |

---

## 🔧 API Reference

### `GET /api/vocab`
Paginate through Module 1 vocabulary.

**Query params**:
- `page` (default `1`)
- `per_page` (default `10`)

**Response**:
```json
{
  "vocab": [
    {"id":1,"japanese":"こんにちは","reading":"Konnichiwa","meaning":"Hello (midday)","category":"greeting"},
    ...
  ],
  "total": 10
}
```

### `GET /api/progress?user_id=1`
Fetch a user's learned status for all vocab.

**Response**:
```json
{
  "progress": [
    {"japanese":"こんにちは","reading":"Konnichiwa","meaning":"Hello (midday)","category":"greeting","learned":true},
    {"japanese":"ありがとう","reading":"Arigatou","meaning":"Thank you","category":"gratitude","learned":false},
    ...
  ]
}
```

### `POST /api/progress`
Mark a vocab item as learned (or un‑learned).

**Body JSON**:
```json
{
  "user_id": 1,
  "vocab_id": 3,
  "learned": true
}
```

**Response**:
```json
{"status": "updated"}
```

---

## 🛠️ Development & Customisation

### Add More N5 Vocab
Edit `init.sql` and add `INSERT IGNORE INTO vocab (...) VALUES (...)`. The backend will ignore duplicates.

### Implement Spaced Repetition (SRS)
Extend the `progress` table with `last_reviewed` and `next_review` columns, then add a new endpoint `/api/review` that returns items where `next_review <= NOW()`. Update the UI to show a “Review” button.

### Add Phonetics / Record & Compare
- Frontend: use `navigator.mediaDevices.getUserMedia` to record audio.
- Send the recorded `Blob` to the Flask backend.
- Use [Google Cloud Speech-to-Text](https://cloud.google.com/speech-to-text) or an on‑device model to compute a similarity score.
- Return the score to the user and award a “Good pronunciation” badge.

### User Authentication
Replace the simple `user_id` input with a login/register flow. Store JWT or session cookies, and protect the `/api/progress` routes.

### Deploy to Production
- Use **nginx** as a reverse‑proxy in front of the Flask container.
- Set `SECRET_KEY` and other env vars via a `.env` file (never hard‑code passwords).
- Enable HTTPS via Let's Encrypt (Certbot) or host on a PaaS (Fly, Railway, Render).

---

## 📜 License

This project is open source under the **MIT License**. Feel free to use, modify, and distribute it for personal or commercial purposes.

---

## 🙋‍♂️ Need Help?

- Open an issue on the GitHub repository.
- Contact me directly if you're working on a related project and want to collaborate.
- Want to add a new module (Katakana, Grammar, Kanji)? Just let me know – I can generate the additional SQL, API routes, and React components instantly.

---

**Happy learning! 🇯🇵✨**