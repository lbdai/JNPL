import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { dayTheme, getVocabVisual } from "./vocabVisuals";
import "./App.css";

// Relative URL: works via the Vite proxy in dev and via Flask in production,
// and from any device on the LAN (no hard-coded localhost).
const API = "/api";
const TOKEN_KEY = "jpnl_token";

function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch (err) {
    return "";
  }
}

function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch (err) {
    /* ignore storage errors */
  }
}

// Check if the user is authenticated by verifying the token with the backend.
async function checkAuth() {
  const token = getStoredToken();
  if (!token) return false;
  try {
    const res = await fetch(`${API}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.ok;
  } catch (err) {
    return false;
  }
}

// Authenticated fetch: attaches the session token and lets the app react to
// expired sessions (401) by returning to the login screen.
async function apiFetch(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = getStoredToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(`${API}${path}`, { ...options, headers });
  if (res.status === 401 && !path.startsWith("/auth/")) {
    window.dispatchEvent(new CustomEvent("jpnl:unauthorized"));
  }
  return res;
}

const TYPE_LABELS = {
  meaning: "Nghĩa của từ",
  reading: "Cách đọc",
  japanese: "Chọn từ tiếng Nhật",
  grammar_pattern: "Mẫu câu hôm nay",
  grammar_example: "Dịch câu ví dụ",
};

const LETTERS = ["A", "B", "C", "D"];

/* ----------------------------------------------------- score helpers ----- */
const SCORE_KIND_META = {
  vocab: { emoji: "🖼️", label: "Học từ vựng" },
  quiz: { emoji: "📝", label: "Bài kiểm tra" },
  boss: { emoji: "⚔️", label: "Đấu Boss" },
  game: { emoji: "🎮", label: "Trò chơi từ vựng" },
  roleplay: { emoji: "🎭", label: "Nhập vai" },
};

function formatScoreDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function toAward(json) {
  if (!json) return null;
  return {
    points: json.points_awarded ?? 0,
    breakdown: json.breakdown || null,
    raw_points: json.raw_points ?? null,
    capped: Boolean(json.capped),
    cap: json.game_daily_cap ?? null,
    total: json.total_points ?? null,
    level: json.level || null,
  };
}

function PointsEarned({ award }) {
  if (!award) return null;
  const gained = award.points ?? 0;
  const entries = award.breakdown
    ? Object.entries(award.breakdown).filter(([, value]) => value > 0)
    : [];
  return (
    <div className="points-earned" role="status" aria-live="polite">
      <div className="points-earned-head">
        <span className="points-gain">+{gained} ⭐</span>
        <span className="points-gained-label">
          {gained > 0
            ? "điểm kinh nghiệm"
            : award.capped
              ? "đã đạt giới hạn điểm trò chơi hôm nay"
              : "chưa có điểm thưởng thêm"}
        </span>
      </div>
      {entries.length > 0 && !award.capped && (
        <p className="points-breakdown">
          {entries.map(([label, value]) => `${label} +${value}`).join(" · ")}
        </p>
      )}
      {award.capped && (
        <p className="points-breakdown">
          Ván này được {award.raw_points} điểm, nhưng bé đã đạt giới hạn{" "}
          {award.cap ?? 300} điểm trò chơi hôm nay.
        </p>
      )}
      {award.total != null && (
        <p className="points-total-line">
          Tổng điểm: <strong>{award.total} điểm</strong>
          {award.level
            ? ` · ${award.level.emoji} Cấp ${award.level.number} – ${award.level.name}`
            : ""}
        </p>
      )}
    </div>
  );
}

/* ---------------------------------------------------------- AuthScreen --- */
function AuthScreen({ onAuthed, notice }) {
  const [mode, setMode] = useState("login"); // login | register
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const switchMode = (next) => {
    setMode(next);
    setError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    const name = username.trim();
    if (!name) {
      setError("Bé nhập tên đăng nhập nhé!");
      return;
    }
    if (mode === "register" && !/^[A-Za-z0-9_.]{3,30}$/.test(name)) {
      setError(
        "Tên đăng nhập cần 3–30 ký tự, chỉ gồm chữ không dấu, số, dấu chấm hoặc gạch dưới."
      );
      return;
    }
    if (password.length < 6) {
      setError("Mật khẩu cần ít nhất 6 ký tự.");
      return;
    }
    if (mode === "register" && password !== confirm) {
      setError("Mật khẩu nhập lại chưa khớp. Bé kiểm tra lại nhé!");
      return;
    }
    setBusy(true);
    try {
      const path = mode === "register" ? "/auth/register" : "/auth/login";
      const body =
        mode === "register"
          ? {
              username: name,
              password,
              confirm_password: confirm,
              display_name: displayName.trim(),
            }
          : { username: name, password };
      const res = await fetch(`${API}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          json.error ||
            `Không thể ${mode === "register" ? "đăng ký" : "đăng nhập"} (HTTP ${res.status}).`
        );
        return;
      }
      onAuthed(json.token, json.user);
    } catch (err) {
      setError(`Không kết nối được máy chủ: ${err.message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <aside className="auth-intro">
          <div className="auth-brand">
            <span className="brand-mark">日</span>
            <div>
              <h1>JPNL</h1>
              <p>Học tiếng Nhật N5 vui cùng hình ảnh</p>
            </div>
          </div>
          <h2>Chào mừngbé đến với vườn Nhật ngữ! 🌸</h2>
          <p className="auth-lead">
            Đăng nhập để lưu tiến độ học, tích <strong>điểm kinh nghiệm</strong>, leo
            cấp và sưu tầm huy hiệu nhé!
          </p>
          <ul className="auth-perks">
            <li>
              <span aria-hidden="true">🖼️</span> 25 buổi học · 750 từ vựng có hình
              minh hoạ
            </li>
            <li>
              <span aria-hidden="true">⭐</span> Tích điểm kinh nghiệm, lên cấp và
              nhận huy hiệu
            </li>
            <li>
              <span aria-hidden="true">⚔️</span> Vượt 5 trạm Boss và các trò chơi từ
              vựng
            </li>
            <li>
              <span aria-hidden="true">💾</span> Điểm và tiến độ được lưu riêng cho
              từng tài khoản
            </li>
          </ul>
        </aside>

        <div className="auth-form-side">
          <div className="auth-tabs" role="tablist" aria-label="Đăng nhập hoặc đăng ký">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className={mode === "login" ? "active" : ""}
              onClick={() => switchMode("login")}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              className={mode === "register" ? "active" : ""}
              onClick={() => switchMode("register")}
            >
              Đăng ký
            </button>
          </div>
          <h2 className="auth-title">
            {mode === "login" ? "Bé đã có tài khoản?" : "Tạo tài khoản mới"}
          </h2>
          <p className="auth-sub">
            {mode === "login"
              ? "Đăng nhập để tiếp tục hành trình học tiếng Nhật nhé!"
              : "Chỉ mất một chút thời gian — mọi điểm và tiến độ sẽ được lưu lại cho bé!"}
          </p>
          {notice && !error && (
            <div className="auth-notice" role="status">
              {notice}
            </div>
          )}
          {error && (
            <div className="alert auth-error" role="alert">
              {error}
            </div>
          )}
          <form className="auth-form" onSubmit={submit} noValidate>
            <label className="auth-field">
              <span>Tên đăng nhập</span>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Ví dụ: hana2015"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                disabled={busy}
                maxLength={30}
              />
              {mode === "register" && (
                <small>3–30 ký tự: chữ không dấu, số, dấu chấm hoặc gạch dưới.</small>
              )}
            </label>
            {mode === "register" && (
              <label className="auth-field">
                <span>Tên hiển thị <em>(không bắt buộc)</em></span>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Ví dụ: Bé Hana"
                  autoComplete="nickname"
                  disabled={busy}
                  maxLength={40}
                />
              </label>
            )}
            <label className="auth-field">
              <span>Mật khẩu</span>
              <div className="auth-password">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ít nhất 6 ký tự"
                  autoComplete={mode === "register" ? "new-password" : "current-password"}
                  disabled={busy}
                  maxLength={128}
                />
                <button
                  type="button"
                  className="auth-eye"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  title={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                >
                  {showPassword ? "🙈" : "👁️"}
                </button>
              </div>
            </label>
            {mode === "register" && (
              <label className="auth-field">
                <span>Nhập lại mật khẩu</span>
                <input
                  type={showPassword ? "text" : "password"}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Nhập lại mật khẩu"
                  autoComplete="new-password"
                  disabled={busy}
                  maxLength={128}
                />
              </label>
            )}
            <button type="submit" className="btn accent auth-submit" disabled={busy}>
              {busy
                ? "Đang xử lý…"
                : mode === "login"
                  ? "Đăng nhập 🚀"
                  : "Đăng ký & bắt đầu học 🎉"}
            </button>
          </form>
          <p className="auth-switch">
            {mode === "login" ? (
              <>
                Chưa có tài khoản?{" "}
                <button type="button" onClick={() => switchMode("register")}>
                  Đăng ký ngay
                </button>
              </>
            ) : (
              <>
                Đã có tài khoản?{" "}
                <button type="button" onClick={() => switchMode("login")}>
                  Đăng nhập
                </button>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- Roadmap --- */
function BossGate({ boss, onFight }) {
  const best = boss.best || {};
  const beaten = Boolean(best.beaten);
  return (
    <div className={`journey-boss${beaten ? " beaten" : ""}`}>
      <div className="boss-node" aria-hidden="true">
        {boss.emoji}
      </div>
      <div className="boss-gate-card">
        <span className="boss-gate-eyebrow">
          ⚔️ Trạm Boss · Sau Buổi {boss.day_end}
        </span>
        <h3>
          {boss.name} <span className="boss-jp">{boss.jp_name}</span>
        </h3>
        <p className="boss-theme">{boss.theme}</p>
        <p className="boss-gate-meta">
          {beaten
            ? `🏆 Đã hạ gục · tốt nhất ${best.best_score}/10 câu`
            : `10 câu hỏi · cần đúng ${boss.required_correct} câu để thắng · Buổi ${boss.day_start}–${boss.day_end}`}
        </p>
        <button type="button" className="btn boss-btn" onClick={onFight}>
          {beaten ? "Đấu lại ⚔️" : "Thách đấu ⚔️"}
        </button>
      </div>
    </div>
  );
}

function Roadmap({
  days,
  loading,
  onOpen,
  onOpenBoss,
  onPlay,
  onRolePlay,
  range,
  onRangeChange,
  score,
  onOpenScore,
}) {
  const [bosses, setBosses] = useState([]);

  useEffect(() => {
    let cancelled = false;
    async function loadBosses() {
      try {
        const res = await apiFetch("/bosses");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!cancelled) setBosses(data.bosses || []);
      } catch (err) {
        if (!cancelled) setBosses([]);
      }
    }
    loadBosses();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading && days.length === 0) {
    return <p className="muted">Đang tải lộ trình học…</p>;
  }

  const totalWords = days.reduce((sum, d) => sum + d.vocab_count, 0);
  const completed = days.filter((d) => d.best_score !== null).length;
  const visibleBosses = bosses.filter(
    (b) => b.day_end <= range && days.some((d) => d.day_number === b.day_end)
  );
  const bossByDay = new Map(visibleBosses.map((b) => [b.day_end, b]));
  const lastDayNumber = days.length ? days[days.length - 1].day_number : range;
  const expectedBosses = Math.floor(lastDayNumber / 5);
  const beatenBosses = visibleBosses.filter((b) => b.best && b.best.been).length;
  const nextDay = days.find((d) => d.best_score === null)?.day_number ?? null;

  return (
    <>
      {score && (
        <section className="score-banner" aria-label="Điểm kinh nghiệm của bé">
          <div className="score-banner-badge" aria-hidden="true">
            {score.level.emoji}
          </div>
          <div className="score-banner-main">
            <div className="score-banner-top">
              <span className="eyebrow">⭐ Điểm kinh nghiệm của bé</span>
              <span className="score-banner-level">
                Cấp {score.level.number} · {score.level.name}
              </span>
            </div>
            <div className="score-banner-points">
              <strong>{score.total_points}</strong>
              <span>điểm</span>
            </div>
            <div
              className="score-banner-bar"
              role="progressbar"
              aria-label="Tiến độ lên cấp"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={score.level.progress}
            >
              <div
                className="score-banner-fill"
                style={{ width: `${score.level.progress}%` }}
              />
            </div>
            <p className="score-banner-hint">
              {score.level.is_max
                ? "Bé đã đạt cấp cao nhất — tuyệt vời! 🎉"
                : `Còn ${score.level.to_next} điểm để lên Cấp ${score.level.next_level.number} · ${score.level.next_level.name} ${score.level.next_level.emoji}`}
              {" · "}🔥 Chuỗi {score.streak.current} ngày
              {" · "}🏅 {score.badges.filter((b) => b.earned).length}/
              {score.badges.length} huy hiệu
            </p>
          </div>
          <div className="score-banner-actions">
            <button type="button" className="btn accent" onClick={onOpenScore}>
              Xem điểm của bé →
            </button>
          </div>
        </section>
      )}

      <section className="stats stats-four">
        <div className="stat">
          <strong>{days.length}</strong>
          <span>ngày học</span>
        </div>
        <div className="stat">
          <strong>{totalWords}</strong>
          <span>từ vựng N5</span>
        </div>
        <div className="stat">
          <strong>
            {completed}/{days.length}
          </strong>
          <span>bài kiểm tra đã làm</span>
        </div>
        <div className="stat">
          <strong>
            {beatenBosses}/{expectedBosses}
          </strong>
          <span>boss đã hạ gục</span>
        </div>
      </section>

      <div className="cta-grid">
        <section className="game-cta">
          <div className="game-cta-emoji">🎮</div>
          <div className="game-cta-text">
            <h2>Bé học từ vựng</h2>
            <p>3 trò chơi vui: lật thẻ, chọn nghĩa thật nhanh và nghe & chọn!</p>
          </div>
          <button className="btn accent" onClick={onPlay}>
            Chơi ngay 🚀
          </button>
        </section>

        <section className="game-cta rp-cta">
          <div className="game-cta-emoji">🎭</div>
          <div className="game-cta-text">
            <h2>Bé nhập vai</h2>
            <p>Trò chuyện cùng bạn thú: nghe câu hỏi tiếng Nhật và chọn câu trả lời đúng!</p>
          </div>
          <button className="btn teal" onClick={onRolePlay}>
            Nhập vai ngay 🎭
          </button>
        </section>
      </div>

      <div className="section-row road-head">
        <div>
          <h2 className="section-title">
            {range === 7 ? "Lộ trình 7 ngày" : "Lộ trình 25 ngày N5"}
          </h2>
          <p className="road-sub">
            {range === 7
              ? "Con đường 7 buổi học — vượt qua Mèo Ma ở Buổi 5 để hoàn thành nhé!"
              : "Con đường 25 buổi học — sau mỗi 5 buổi bé sẽ gặp một trạm Boss!"}
          </p>
        </div>
        <div className="section-row-actions">
          <div className="range-toggle" role="group" aria-label="Chọn số ngày học">
            <button
              type="button"
              className={range === 7 ? "active" : ""}
              onClick={() => onRangeChange(7)}
            >
              7 ngày
            </button>
            <button
              type="button"
              className={range === 25 ? "active" : ""}
              onClick={() => onRangeChange(25)}
            >
              🎓 25 ngày
            </button>
          </div>
          <button className="btn ghost small" onClick={onPlay}>
            🎮 Chơi game
          </button>
        </div>
      </div>

      <div className="journey">
        {days.map((d, index) => {
          const side = index % 2 === 0 ? "left" : "right";
          const done = d.best_score !== null;
          const isCurrent = d.day_number === nextDay;
          const boss = bossByDay.get(d.day_number);
          return (
            <Fragment key={d.day_number}>
              <div
                className={`journey-step ${side}${done ? " done" : ""}${
                  isCurrent ? " current" : ""
                }`}
              >
                <div className="journey-rail">
                  <button
                    type="button"
                    className="journey-node"
                    onClick={() => onOpen(d.day_number)}
                    aria-label={`Vào học Ngày ${d.day_number}`}
                    title={`Ngày ${d.day_number}: ${d.title}`}
                  >
                    {d.day_number}
                    {done && <span className="node-check">✓</span>}
                  </button>
                </div>
                <article className="journey-card">
                  <div className="journey-card-top">
                    <span className="day-badge">Ngày {d.day_number}</span>
                    {done ? (
                      <span className="score-badge">
                        {d.best_score}/{d.best_total}
                      </span>
                    ) : (
                      isCurrent && <span className="journey-now">Bắt đầu ngay</span>
                    )}
                  </div>
                  <h3>{d.title}</h3>
                  <p className="pattern-chip">{d.pattern}</p>
                  <p className="muted">
                    {d.vocab_count} từ vựng · 1 mẫu câu
                    {d.attempts > 0 ? ` · đã làm ${d.attempts} lần` : ""}
                  </p>
                  <button
                    className={`btn ${done ? "teal" : "accent"}`}
                    onClick={() => onOpen(d.day_number)}
                  >
                    {done ? `Ôn lại Ngày ${d.day_number} →` : `Vào học Ngày ${d.day_number} →`}
                  </button>
                </article>
              </div>
              {boss && <BossGate boss={boss} onFight={() => onOpenBoss(boss.number)} />}
            </Fragment>
          );
        })}
      </div>
    </>
  );
}

/* ------------------------------------------------ visual vocab artwork --- */
function VocabArt({ vocab, day, large = false, children }) {
  const theme = dayTheme(day);
  const visual = getVocabVisual(vocab.japanese, day);
  return (
    <div className={`vocab-art vtheme-${theme}${large ? " large" : ""}`}>
      <span className="art-deco d1" aria-hidden="true" />
      <span className="art-deco d2" aria-hidden="true" />
      <span className="art-deco d3" aria-hidden="true" />
      <span className="art-main" aria-hidden="true">
        {visual.main}
      </span>
      {visual.accent && (
        <span className="art-accent" aria-hidden="true">
          {visual.accent}
        </span>
      )}
      {children}
    </div>
  );
}

/* ----------------------------------------------------------- VocabCard --- */
function VocabCard({ vocab, revealAll, day, learned, onToggleLearned }) {
  const [manual, setManual] = useState(null);
  const [speaking, setSpeaking] = useState(false);
  const shown = manual === null ? revealAll : manual;

  useEffect(() => {
    setManual(null);
  }, [revealAll]);

  const speak = (event) => {
    event.stopPropagation();
    speakJapanese(vocab.japanese, false);
    setSpeaking(true);
    setTimeout(() => setSpeaking(false), 1100);
  };

  return (
    <div
      className={`vocab-card${shown ? " revealed" : ""}${learned ? " learned" : ""}`}
      onClick={() => setManual(!shown)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setManual(!shown);
        }
      }}
      title={shown ? "Bấm để ẩn nghĩa" : "Bấm để xem nghĩa"}
    >
      <VocabArt vocab={vocab} day={day}>
        <button
          type="button"
          className={`vocab-audio${speaking ? " speaking" : ""}`}
          onClick={speak}
          title="Nghe phát âm"
          aria-label={`Nghe phát âm ${vocab.japanese}`}
        >
          🔊
        </button>
        {learned && (
          <span className="learned-badge" title="Bé đã nhớ từ này">
            ✓
          </span>
        )}
      </VocabArt>
      <div className="vocab-body">
        <p className="vocab-jp">{vocab.japanese}</p>
        <p className={`vocab-reading${shown ? "" : " hidden-text"}`}>
          {shown ? vocab.reading : "—"}
        </p>
        <p className={`vocab-meaning${shown ? "" : " hidden-text"}`}>
          {shown ? vocab.meaning : "—"}
        </p>
        <p className="vocab-hint">{shown ? "Bấm để ẩn nghĩa" : "Bấm để xem nghĩa"}</p>
        <button
          type="button"
          className={`learned-toggle${learned ? " active" : ""}`}
          onClick={(event) => {
            event.stopPropagation();
            if (onToggleLearned) onToggleLearned(vocab.id);
          }}
          aria-pressed={learned}
        >
          {learned ? "✓ Đã nhớ" : "＋ Bé đã nhớ"}
        </button>
      </div>
    </div>
  );
}

function readLearned(day) {
  try {
    const raw = localStorage.getItem(`jpnl_learned_d${day}`);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch (err) {
    return new Set();
  }
}

function persistLearned(day, set) {
  try {
    localStorage.setItem(`jpnl_learned_d${day}`, JSON.stringify([...set]));
  } catch (err) {
    /* ignore storage errors */
  }
}

function shuffleList(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/* ------------------------------------------------------------- DayView --- */
function DayView({
  day,
  onBack,
  onStartQuiz,
  onPlayGame,
  onRolePlay,
  score,
  onScoreChange,
}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [revealAll, setRevealAll] = useState(false);
  const [order, setOrder] = useState([]);
  const [studyIndex, setStudyIndex] = useState(0);
  const [studyRevealed, setStudyRevealed] = useState(true);
  const [studySpeaking, setStudySpeaking] = useState(false);
  const [learned, setLearned] = useState(() => readLearned(day));
  const [filter, setFilter] = useState("all");
  const [flash, setFlash] = useState(null);
  const flashTimer = useRef(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        setData(null);
        setError("");
        setRevealAll(false);
        setOrder([]);
        setStudyIndex(0);
        setStudyRevealed(true);
        setFilter("all");
        const res = await apiFetch(`/days/${day}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (!cancelled) {
          setData(json);
          setOrder(json.vocab.map((_, i) => i));
        }
      } catch (err) {
        if (!cancelled) setError(`Không tải được bài học Ngày ${day}: ${err.message}`);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [day]);

  // Learned words live on the learner's account. Progress saved earlier in
  // localStorage is migrated to the account on first visit.
  useEffect(() => {
    let cancelled = false;
    setLearned(readLearned(day));

    async function syncLearned() {
      try {
        const res = await apiFetch(`/progress?day=${day}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const serverIds = new Set(
          (json.progress || []).filter((p) => Number(p.learned) === 1).map((p) => p.id)
        );
        const localIds = [...readLearned(day)];
        const missing = localIds.filter((id) => !serverIds.has(id));
        if (missing.length) {
          const results = await Promise.all(
            missing.map((id) =>
              apiFetch("/score/vocab", {
                method: "POST",
                body: JSON.stringify({ vocab_id: id, learned: true }),
              })
                .then((r) => (r.ok ? r.json() : null))
                .catch(() => null)
            )
          );
          missing.forEach((id) => serverIds.add(id));
          if (!cancelled && results.some((r) => r && r.points_awarded > 0) && onScoreChange) {
            onScoreChange();
          }
        }
        if (cancelled) return;
        setLearned(serverIds);
        persistLearned(day, serverIds);
      } catch (err) {
        /* Backend unavailable: keep the local progress as a fallback. */
      }
    }

    syncLearned();
    return () => {
      cancelled = true;
    };
  }, [day, onScoreChange]);

  useEffect(
    () => () => {
      if (flashTimer.current) clearTimeout(flashTimer.current);
    },
    []
  );

  const showFlash = (points) => {
    if (!points) return;
    setFlash(`+${points} ⭐`);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(null), 1800);
  };

  const toggleLearned = (vocabId) => {
    const willLearn = !learned.has(vocabId);
    const next = new Set(learned);
    if (willLearn) next.add(vocabId);
    else next.delete(vocabId);
    setLearned(next);
    persistLearned(day, next);
    apiFetch("/score/vocab", {
      method: "POST",
      body: JSON.stringify({ vocab_id: vocabId, learned: willLearn }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!json) return;
        if (json.points_awarded > 0) {
          showFlash(json.points_awarded);
          if (onScoreChange) onScoreChange();
        }
      })
      .catch(() => {
        /* Learning progress stays saved locally when offline. */
      });
  };

  if (error) return <div className="alert">{error}</div>;
  if (!data) return <p className="muted">Đang tải bài học Ngày {day}…</p>;

  const total = data.vocab.length;
  const safeOrder = order.length === total ? order : data.vocab.map((_, i) => i);
  const studyWord = data.vocab[safeOrder[studyIndex] ?? 0];
  const learnedCount = data.vocab.filter((v) => learned.has(v.id)).length;
  const theme = dayTheme(data.day_number);

  const goStudy = (delta) => {
    setStudyIndex((studyIndex + delta + total) % total);
    setStudyRevealed(true);
  };

  const shuffleStudy = () => {
    setOrder(shuffleList(safeOrder));
    setStudyIndex(0);
    setStudyRevealed(true);
  };

  const speakStudy = () => {
    speakJapanese(studyWord.japanese, false);
    setStudySpeaking(true);
    setTimeout(() => setStudySpeaking(false), 1100);
  };

  const markStudy = () => {
    const wasLearned = learned.has(studyWord.id);
    toggleLearned(studyWord.id);
    if (!wasLearned) goStudy(1);
  };

  const filteredVocab = data.vocab.filter((v) => {
    if (filter === "done") return learned.has(v.id);
    if (filter === "todo") return !learned.has(v.id);
    return true;
  });

  return (
    <>
      <section className={`lesson-card day-hero vtheme-${theme}`}>
        <div className="lesson-head">
          <div>
            <span className="eyebrow">
              Ngày {data.day_number} · {total} từ vựng
            </span>
            <h2>{data.title}</h2>
            <p className="day-hero-sub">
              🖼️ Học từ vựng qua hình ảnh minh hoạ — nhìn hình, nghe phát âm và ghi nhớ thật nhanh!
            </p>
            <div className="day-hero-stats">
              <span>🖼️ {total} hình minh hoạ</span>
              <span>🔊 Có phát âm mẫu</span>
              <span>✅ Đã nhớ {learnedCount}/{total} từ</span>
              <span>
                ⭐ {score ? `${score.total_points} điểm KN` : "Đang tính điểm…"}
              </span>
            </div>
          </div>
          <div className="lesson-head-actions">
            <button className="btn teal" onClick={onPlayGame}>
              🎮 Chơi game
            </button>
            {data.day_number <= 7 && (
              <button className="btn teal" onClick={onRolePlay}>
                🎭 Nhập vai
              </button>
            )}
            <button className="btn accent" onClick={onStartQuiz}>
              Làm bài kiểm tra →
            </button>
          </div>
        </div>

        <div className="pattern-block">
          <span className="pattern-label">Công thức câu hôm nay</span>
          <p className="pattern">{data.pattern}</p>
          <p className="explain">{data.explanation}</p>
        </div>

        <div className="example">
          <div className="example-head">
            <p className="example-jp">{data.example_jp}</p>
            <button
              type="button"
              className="btn ghost small"
              onClick={() => speakJapanese(data.example_jp, false)}
            >
              🔊 Nghe câu ví dụ
            </button>
          </div>
          <p className="example-reading">{data.example_reading}</p>
          <p className="example-meaning">{data.example_meaning}</p>
        </div>
      </section>

      <section className="study-deck">
        <div className="study-deck-head">
          <div>
            <span className="eyebrow">🖼️ Học bằng hình ảnh</span>
            <h3>Thẻ từ vựng Ngày {data.day_number}</h3>
          </div>
          <div className="study-deck-actions">
            {flash && (
              <span className="award-flash" role="status" aria-live="polite">
                {flash}
              </span>
            )}
            <span className="study-counter">
              Từ {studyIndex + 1}/{total} · đã nhớ {learnedCount}/{total}
            </span>
            <button type="button" className="btn ghost small" onClick={shuffleStudy}>
              🎲 Xáo trộn
            </button>
          </div>
        </div>

        <div
          className="study-progress"
          role="progressbar"
          aria-label="Số từ bé đã nhớ"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={learnedCount}
        >
          <div
            className="study-progress-fill"
            style={{ width: `${total ? (learnedCount / total) * 100 : 0}%` }}
          />
        </div>

        <div className="study-card" key={studyWord.id}>
          <VocabArt vocab={studyWord} day={data.day_number} large>
            <span className="study-art-badge">
              Hình {studyIndex + 1}/{total}
            </span>
            {learned.has(studyWord.id) && (
              <span className="learned-badge" title="Bé đã nhớ từ này">
                ✓
              </span>
            )}
          </VocabArt>

          <div className="study-info">
            <div className="study-topline">
              <span className="day-badge">Ngày {data.day_number}</span>
              {learned.has(studyWord.id) && <span className="score-badge">✓ Đã nhớ</span>}
            </div>
            <p className="study-jp">{studyWord.japanese}</p>
            <p className="study-reading">{studyWord.reading}</p>
            <div className={`study-meaning${studyRevealed ? "" : " blurred"}`}>
              {studyRevealed ? studyWord.meaning : "Bé đoán xem hình này nói về điều gì? 🤔"}
            </div>

            <div className="study-audio-row">
              <button
                type="button"
                className={`btn teal${studySpeaking ? " speaking" : ""}`}
                onClick={speakStudy}
              >
                🔊 Nghe phát âm
              </button>
              <button
                type="button"
                className="btn ghost"
                onClick={() => setStudyRevealed((v) => !v)}
              >
                {studyRevealed ? "🙈 Ẩn nghĩa để tự kiểm tra" : "👀 Hiện nghĩa"}
              </button>
            </div>

            <div className="study-nav">
              <button type="button" className="btn ghost" onClick={() => goStudy(-1)}>
                ← Từ trước
              </button>
              <button
                type="button"
                className={`btn ${learned.has(studyWord.id) ? "teal" : "accent"}`}
                onClick={markStudy}
              >
                {learned.has(studyWord.id) ? "✓ Đã nhớ" : "✓ Bé đã nhớ từ này"}
              </button>
              <button type="button" className="btn ghost" onClick={() => goStudy(1)}>
                Từ tiếp →
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="list-head vocab-list-head">
        <div>
          <h3>Tất cả {total} từ vựng Ngày {data.day_number}</h3>
          <p className="road-sub">Nhìn hình đoán nghĩa — bấm vào thẻ để lật/ẩn nghĩa.</p>
        </div>
        <div className="vocab-tools">
          <div className="range-toggle vocab-filter" role="group" aria-label="Lọc từ vựng">
            <button
              type="button"
              className={filter === "all" ? "active" : ""}
              onClick={() => setFilter("all")}
            >
              Tất cả ({total})
            </button>
            <button
              type="button"
              className={filter === "todo" ? "active" : ""}
              onClick={() => setFilter("todo")}
            >
              Chưa nhớ ({total - learnedCount})
            </button>
            <button
              type="button"
              className={filter === "done" ? "active" : ""}
              onClick={() => setFilter("done")}
            >
              Đã nhớ ({learnedCount})
            </button>
          </div>
          <button className="btn ghost small" onClick={() => setRevealAll((v) => !v)}>
            {revealAll ? "Ẩn tất cả nghĩa" : "Hiện tất cả nghĩa"}
          </button>
        </div>
      </div>

      {filteredVocab.length === 0 ? (
        <div className="vocab-empty">
          <span aria-hidden="true">{filter === "done" ? "🖼️" : "🎉"}</span>
          <p>
            {filter === "done"
              ? "Bé chưa đánh dấu từ nào. Học thẻ phía trên rồi bấm “Bé đã nhớ từ này” nhé!"
              : "Tuyệt vời! Bé đã nhớ hết 30 từ của ngày này!"}
          </p>
        </div>
      ) : (
        <div className="vocab-grid">
          {filteredVocab.map((v) => (
            <VocabCard
              key={v.id}
              vocab={v}
              day={data.day_number}
              revealAll={revealAll}
              learned={learned.has(v.id)}
              onToggleLearned={toggleLearned}
            />
          ))}
        </div>
      )}

      <div className="bottom-actions">
        <button className="btn ghost" onClick={onBack}>
          ← Về lộ trình
        </button>
        <div className="bottom-actions-right">
          <button className="btn teal" onClick={onPlayGame}>
            🎮 Chơi game với 30 từ này
          </button>
          {data.day_number <= 7 && (
            <button className="btn teal" onClick={onRolePlay}>
              🎭 Nhập vai Ngày {data.day_number}
            </button>
          )}
          <button className="btn accent" onClick={onStartQuiz}>
            Kiểm tra kiến thức Ngày {data.day_number} →
          </button>
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------ QuizView --- */
function QuizView({ day, onBack, onFinish, onScoreChange, score }) {
  const [quiz, setQuiz] = useState(null);
  const [error, setError] = useState("");
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadQuiz = useCallback(async () => {
    try {
      setQuiz(null);
      setError("");
      setResult(null);
      setIndex(0);
      setAnswers({});
      const res = await apiFetch(`/quiz/${day}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setQuiz(json);
    } catch (err) {
      setError(`Không tạo được bài kiểm tra Ngày ${day}: ${err.message}`);
    }
  }, [day]);

  useEffect(() => {
    loadQuiz();
  }, [loadQuiz]);

  if (error) {
    return (
      <div className="quiz-shell">
        <div className="alert">{error}</div>
        <button className="btn ghost" onClick={onBack}>
          ← Về bài học
        </button>
      </div>
    );
  }

  if (!quiz) return <p className="muted">Đang tạo bài kiểm tra…</p>;

  const questions = quiz.questions;
  const total = questions.length;

  /* ----------------------------- Result ----------------------------- */
  if (result) {
    const percent = Math.round((result.score / result.total) * 100);
    const ringColor = percent >= 70 ? "#2e7d32" : percent >= 50 ? "#b8860b" : "#c62828";
    const message =
      percent >= 90
        ? "Xuất sắc! Bạn đã nắm rất vững nội dung hôm nay."
        : percent >= 70
          ? "Tốt lắm! Xem lại vài câu sai là ổn."
          : percent >= 50
            ? "Khá ổn, nhưng nên ôn lại từ vựng và mẫu câu hôm nay."
            : "Đừng lo, hãy học lại 30 từ và mẫu câu rồi thử lại nhé!";

    return (
      <div className="quiz-shell">
        <div className="score-panel">
          <div
            className="score-ring"
            style={{
              background: `conic-gradient(${ringColor} ${percent * 3.6}deg, #e9e4da 0deg)`,
            }}
          >
            <div className="score-inner">
              <strong>
                {result.score}/{result.total}
              </strong>
              <span>{percent}%</span>
            </div>
          </div>
          <h2 className="result-title">Kết quả kiểm tra Ngày {day}</h2>
          <p className="result-sub">{message}</p>
          {result.award && <PointsEarned award={result.award} />}
          <div className="result-actions">
            <button className="btn ghost" onClick={onBack}>
              ← Học lại Ngày {day}
            </button>
            <button className="btn teal" onClick={loadQuiz} disabled={saving}>
              Làm lại bài mới
            </button>
          </div>
        </div>

        <h3 className="section-title">Xem lại bài làm</h3>
        <div className="review">
          {questions.map((q, i) => {
            const chosen = answers[i];
            const isCorrect = chosen === q.answer;
            return (
              <div
                key={i}
                className={`review-item ${isCorrect ? "correct" : "wrong"}`}
              >
                <div className="review-head">
                  {isCorrect ? "✓ Đúng" : "✗ Sai"} · Câu {i + 1}
                </div>
                <p className="review-prompt">
                  {q.prompt}
                  {q.display ? ` (${q.display})` : ""}
                </p>
                {!isCorrect && (
                  <p className="review-answer">
                    Bạn chọn: <strong>{q.options[chosen] ?? "Chưa trả lời"}</strong>
                  </p>
                )}
                <p className="review-answer">
                  Đáp án đúng: <strong>{q.options[q.answer]}</strong>
                </p>
                <p className="review-explain">💡 {q.explanation}</p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  /* ---------------------------- Question ---------------------------- */
  const q = questions[index];
  const chosen = answers[index];
  const isLast = index === total - 1;

  const selectOption = (optIndex) => {
    setAnswers((prev) => ({ ...prev, [index]: optIndex }));
  };

  const handleSubmit = async () => {
    const score = questions.reduce(
      (sum, question, i) => sum + (answers[i] === question.answer ? 1 : 0),
      0
    );
    setSaving(true);
    let saved = null;
    try {
      const res = await apiFetch("/quiz/submit", {
        method: "POST",
        body: JSON.stringify({
          day_number: day,
          score,
          total,
        }),
      });
      if (res.ok) saved = await res.json();
    } catch (err) {
      console.error("Failed to save quiz result:", err);
    }
    setSaving(false);
    setResult({ score, total, award: toAward(saved) });
    if (saved && saved.points_awarded > 0 && onScoreChange) onScoreChange();
    if (onFinish) onFinish();
  };

  return (
    <div className="quiz-shell">
      <div className="quiz-progress">
        <div className="quiz-meta">
          <span>
            Ngày {day} · {quiz.title}
          </span>
          <span className="quiz-meta-mid">
            ⭐ {score ? `${score.total_points} điểm KN` : "Đang tính điểm…"} · đúng
            +10/câu
          </span>
          <span>
            Câu {index + 1}/{total}
          </span>
        </div>
        <div className="progress-track">
          <div
            className="progress-fill"
            style={{ width: `${((index + 1) / total) * 100}%` }}
          />
        </div>
      </div>

      <div className="quiz-card">
        <span className="quiz-type">{TYPE_LABELS[q.type] || "Câu hỏi"}</span>
        <p className="quiz-prompt">{q.prompt}</p>
        {q.display && <p className="quiz-display">{q.display}</p>}

        <div className="options">
          {q.options.map((opt, i) => (
            <button
              key={i}
              type="button"
              className={`option${chosen === i ? " selected" : ""}`}
              onClick={() => selectOption(i)}
            >
              <span className="option-letter">{LETTERS[i] || i + 1}</span>
              <span>{opt}</span>
            </button>
          ))}
        </div>

        <div className="quiz-nav">
          <button
            className="btn ghost"
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            disabled={index === 0}
          >
            ← Câu trước
          </button>
          {isLast ? (
            <button
              className="btn accent"
              onClick={handleSubmit}
              disabled={chosen === undefined || saving}
            >
              {saving ? "Đang lưu…" : "Nộp bài"}
            </button>
          ) : (
            <button
              className="btn accent"
              onClick={() => setIndex((i) => Math.min(total - 1, i + 1))}
              disabled={chosen === undefined}
            >
              Câu tiếp theo →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- Game ----- */
const CARD_HUES = [8, 28, 45, 95, 150, 175, 200, 225, 260, 285, 315, 340];
const CONFETTI_COLORS = ["#c8443b", "#e0a53f", "#2f5d62", "#7a5cc6", "#e07a5f", "#3d9970", "#4a90d9"];

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

const bestKey = (day, pairs) => `jpnl_game_best_${day}_${pairs}`;

let audioCtx = null;
function getAudioCtx() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

function playNotes(notes, muted) {
  if (muted) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  notes.forEach(([freq, start, duration]) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, now + start);
    gain.gain.exponentialRampToValueAtTime(0.16, now + start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now + start);
    osc.stop(now + start + duration + 0.03);
  });
}

function speakJapanese(text, muted) {
  if (muted || !text || !("speechSynthesis" in window)) return;
  try {
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending) synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "ja-JP";
    // Pick an explicit Japanese voice so browsers with many voices don't
    // fall back to a non-Japanese one (which often stays silent).
    const jaVoice = synth
      .getVoices()
      .find((voice) => /^ja([-_]|$)/i.test(voice.lang));
    if (jaVoice) utterance.voice = jaVoice;
    utterance.rate = 0.82;
    synth.speak(utterance);
  } catch (err) {
    /* Speech synthesis is optional. */
  }
}

const WEEK_SIZE = 7;
const quizBestKey = (mode, scope) => `jpnl_game_quiz_best_${mode}_${scope}`;

function buildWeeks(days) {
  const weeks = [];
  days.forEach((d) => {
    const number = Math.ceil(d.day_number / WEEK_SIZE);
    let week = weeks.find((w) => w.number === number);
    if (!week) {
      week = { number, start: d.day_number, end: d.day_number, days: [] };
      weeks.push(week);
    }
    week.days.push(d);
    week.end = d.day_number;
  });
  return weeks;
}

function buildQuizQuestions(words, count = 10) {
  const byMeaning = new Map();
  words.forEach((word) => {
    if (!byMeaning.has(word.meaning)) byMeaning.set(word.meaning, word);
  });
  const unique = [...byMeaning.values()];
  const picked = shuffle(unique).slice(0, Math.min(count, unique.length));
  const meanings = unique.map((word) => word.meaning);
  return picked.map((word) => ({
    word,
    options: shuffle([
      word.meaning,
      ...shuffle(meanings.filter((m) => m !== word.meaning)).slice(0, 3),
    ]),
  }));
}

/* ---------------------------------------------------------- quiz game --- */
function QuizGame({
  words,
  mode,
  muted,
  scopeLabel,
  totalPoints,
  onToggleMute,
  onExit,
  onBack,
  onFinish,
}) {
  const [questions] = useState(() => buildQuizQuestions(words, 10));
  const [index, setIndex] = useState(0);
  const [wrongPicks, setWrongPicks] = useState([]);