import { useCallback, useEffect, useMemo, useState } from "react";

const TOKEN_KEY = "jpnl_token";
const API = "/api";

const MODES = [
  { id: "cards", label: "Thẻ học", emoji: "🃏" },
  { id: "list", label: "Danh sách", emoji: "📚" },
  { id: "quiz", label: "Luyện tập", emoji: "🎯" },
];

const QUIZ_KINDS = ["meaning", "pattern", "example"];

class AuthRequiredError extends Error {}

function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

async function apiFetch(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(`${API}${path}`, { ...options, headers });
  if (res.status === 401) throw new AuthRequiredError("Phiên đăng nhập đã hết hạn.");
  return res;
}

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function speakJapanese(text) {
  if (!text || typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "ja-JP";
    utterance.rate = 0.8;
    window.speechSynthesis.speak(utterance);
  } catch {
    /* Speech is a bonus; ignore browsers without support. */
  }
}

function starsFor(score, total) {
  if (total <= 0) return 0;
  if (score >= total) return 3;
  if (score >= total * 0.7) return 2;
  if (score >= total * 0.4) return 1;
  return 0;
}

function buildQuestions(items) {
  const picked = shuffle(items).slice(0, Math.min(10, items.length));
  const patterns = [...new Set(items.map((item) => item.pattern))];
  const meanings = [...new Set(items.map((item) => item.meaning))];

  return picked.map((item, index) => {
    const kind = QUIZ_KINDS[index % QUIZ_KINDS.length];
    if (kind === "meaning") {
      const answer = item.meaning;
      const distractors = shuffle(meanings.filter((option) => option !== answer)).slice(0, 3);
      return {
        kind,
        item,
        display: item.pattern,
        prompt: "Mẫu câu này có nghĩa là gì?",
        answer,
        options: shuffle([answer, ...distractors]),
      };
    }
    const answer = item.pattern;
    const distractors = shuffle(patterns.filter((option) => option !== answer)).slice(0, 3);
    if (kind === "pattern") {
      return {
        kind,
        item,
        display: "",
        prompt: `Cấu trúc nào diễn tả ý: “${item.meaning}”?`,
        answer,
        options: shuffle([answer, ...distractors]),
      };
    }
    return {
      kind,
      item,
      display: item.example_jp,
      prompt: "Câu ví dụ này dùng mẫu câu nào?",
      answer,
      options: shuffle([answer, ...distractors]),
    };
  });
}

/* --------------------------------------------------------------- page ----- */
export default function Sentences() {
  const [status, setStatus] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [data, setData] = useState(null);
  const [learned, setLearned] = useState({});
  const [levelId, setLevelId] = useState("n5");
  const [mode, setMode] = useState("cards");
  const [toast, setToast] = useState(null);

  useEffect(() => {
    document.title = "Cấu trúc câu N5–N1 – JPNL";
    return () => {
      document.title = "JPNL – Bé học tiếng Nhật N5";
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!getToken()) {
        setStatus("auth");
        return;
      }
      try {
        const [dataRes, progressRes] = await Promise.all([
          apiFetch("/sentences"),
          apiFetch("/sentences/progress"),
        ]);
        if (!dataRes.ok || !progressRes.ok) {
          throw new Error(`HTTP ${dataRes.status}/${progressRes.status}`);
        }
        const [dataJson, progressJson] = await Promise.all([
          dataRes.json(),
          progressRes.json(),
        ]);
        if (cancelled) return;
        setData(dataJson);
        const map = {};
        (progressJson.learned || []).forEach((key) => {
          map[key] = true;
        });
        setLearned(map);
        if (dataJson.levels?.length && !dataJson.levels.some((lv) => lv.id === "n5")) {
          setLevelId(dataJson.levels[0].id);
        }
        setStatus("ready");
      } catch (error) {
        if (cancelled) return;
        if (error instanceof AuthRequiredError) {
          setStatus("auth");
          return;
        }
        setErrorMessage(error.message || "Không tải được dữ liệu.");
        setStatus("error");
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const itemByKey = useMemo(() => {
    const map = new Map();
    (data?.levels || []).forEach((level) => {
      level.groups.forEach((group) => {
        group.items.forEach((item) => map.set(item.key, item));
      });
    });
    return map;
  }, [data]);

  const counts = useMemo(() => {
    const result = {};
    (data?.levels || []).forEach((level) => {
      result[level.id] = { learned: 0, total: level.count };
    });
    Object.keys(learned).forEach((key) => {
      if (!learned[key]) return;
      const id = key.split(":", 1)[0];
      if (result[id]) result[id].learned += 1;
    });
    return result;
  }, [data, learned]);

  const activeLevel = useMemo(() => {
    if (!data?.levels?.length) return null;
    return data.levels.find((level) => level.id === levelId) || data.levels[0];
  }, [data, levelId]);

  const activeItems = useMemo(() => {
    if (!activeLevel) return [];
    return activeLevel.groups.flatMap((group) => group.items);
  }, [activeLevel]);

  const toggleLearned = useCallback(
    async (key) => {
      const next = !learned[key];
      const item = itemByKey.get(key);
      setLearned((prev) => ({ ...prev, [key]: next }));
      try {
        const res = await apiFetch("/sentences/progress", {
          method: "POST",
          body: JSON.stringify({ key, learned: next }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const result = await res.json().catch(() => ({}));
        if (next) {
          setToast({
            tone: "good",
            text:
              result.points_awarded > 0
                ? `+${result.points_awarded} điểm · Đã nhớ ${item?.pattern || "mẫu câu"}`
                : `Đã nhớ ${item?.pattern || "mẫu câu"}`,
          });
        } else {
          setToast({ tone: "good", text: `Đã bỏ đánh dấu ${item?.pattern || "mẫu câu"}` });
        }
      } catch (error) {
        if (error instanceof AuthRequiredError) {
          setStatus("auth");
          return;
        }
        setLearned((prev) => ({ ...prev, [key]: !next }));
        setToast({ tone: "bad", text: "Chưa lưu được, bé thử lại nhé!" });
      }
    },
    [itemByKey, learned]
  );

  if (status === "loading") {
    return (
      <div className="sent-app sent-center">
        <div className="sent-loader" role="status">
          Đang mở vườn cấu trúc câu… 🧩
        </div>
      </div>
    );
  }

  if (status === "auth") {
    return (
      <div className="sent-app sent-center">
        <section className="sent-panel sent-auth-card">
          <span className="sent-auth-emoji" aria-hidden="true">
            🔐
          </span>
          <h1>Bé cần đăng nhập</h1>
          <p>Đăng nhập để lưu tiến độ học cấu trúc câu N5–N1 của bé nhé!</p>
          <a className="sent-btn sent-btn-primary" href="/">
            Về trang đăng nhập
          </a>
        </section>
      </div>
    );
  }

  if (status === "error" || !data || !activeLevel) {
    return (
      <div className="sent-app sent-center">
        <section className="sent-panel sent-auth-card">
          <span className="sent-auth-emoji" aria-hidden="true">
            😵
          </span>
          <h1>Không tải được dữ liệu</h1>
          <p>{errorMessage || "Dữ liệu cấu trúc câu chưa sẵn sàng."}</p>
          <a className="sent-btn sent-btn-primary" href="/sentences">
            Thử lại
          </a>
        </section>
      </div>
    );
  }

  const totalLearned = Object.values(counts).reduce((sum, stat) => sum + stat.learned, 0);
  const totalItems = data.total;

  return (
    <div className="sent-app">
      <header className="sent-hero">
        <div className="sent-hero-inner">
          <a className="sent-back" href="/">
            ← Về lộ trình
          </a>
          <div className="sent-hero-title">
            <span className="sent-hero-mark" aria-hidden="true">
              文
            </span>
            <div>
              <h1>Học cấu trúc câu N5 → N1</h1>
              <p>
                {totalItems} mẫu ngữ pháp theo chương trình JLPT — xem cấu tạo, cách dùng, ví dụ và
                đánh dấu mẫu câu bé đã nhớ.
              </p>
            </div>
          </div>
          <div className="sent-hero-score" aria-label="Tiến độ tổng">
            <strong>{totalLearned}</strong>
            <span>/ {totalItems} mẫu câu đã nhớ</span>
          </div>
        </div>
      </header>

      <main className="sent-main">
        <section className="sent-stats" aria-label="Tiến độ theo cấp độ JLPT">
          {data.levels.map((level) => {
            const stat = counts[level.id] || { learned: 0, total: level.count };
            const percent = stat.total ? Math.round((stat.learned * 100) / stat.total) : 0;
            return (
              <button
                key={level.id}
                type="button"
                className={`sent-stat${levelId === level.id ? " active" : ""}`}
                onClick={() => setLevelId(level.id)}
              >
                <span className="sent-stat-emoji" aria-hidden="true">
                  {level.emoji}
                </span>
                <span className="sent-stat-body">
                  <span className="sent-stat-name">
                    {level.label} <em>{level.name}</em>
                  </span>
                  <span className="sent-stat-bar">
                    <span style={{ width: `${percent}%` }} />
                  </span>
                  <span className="sent-stat-count">
                    {stat.learned}/{stat.total} mẫu · {percent}%
                  </span>
                </span>
              </button>
            );
          })}
        </section>

        <div className="sent-toolbar">
          <div className="sent-tabs" role="tablist" aria-label="Chọn cấp độ JLPT">
            {data.levels.map((level) => (
              <button
                key={level.id}
                type="button"
                role="tab"
                aria-selected={levelId === level.id}
                className={levelId === level.id ? "active" : ""}
                onClick={() => setLevelId(level.id)}
              >
                {level.label}
              </button>
            ))}
          </div>
          <div className="sent-modes" role="group" aria-label="Chọn cách học">
            {MODES.map((entry) => (
              <button
                key={entry.id}
                type="button"
                className={mode === entry.id ? "active" : ""}
                onClick={() => setMode(entry.id)}
              >
                <span aria-hidden="true">{entry.emoji}</span> {entry.label}
              </button>
            ))}
          </div>
        </div>

        <section className="sent-level-info" aria-label={`Thông tin cấp độ ${activeLevel.label}`}>
          <div className="sent-level-text">
            <h2>
              {activeLevel.emoji} {activeLevel.label} · {activeLevel.name}{" "}
              <span lang="ja">{activeLevel.jp}</span>
            </h2>
            <p>{activeLevel.description}</p>
            <p className="sent-exam-note">
              <strong>{activeLevel.exam}:</strong> {activeLevel.exam_note}
            </p>
          </div>
          <div className="sent-group-chips" aria-label="Nhóm mẫu câu">
            {activeLevel.groups.map((group) => {
              const done = group.items.filter((item) => learned[item.key]).length;
              return (
                <span key={group.id} className="sent-chip">
                  {group.emoji} {group.title}{" "}
                  <b>
                    {done}/{group.items.length}
                  </b>
                </span>
              );
            })}
          </div>
        </section>

        {mode === "cards" && (
          <CardDeck
            key={activeLevel.id}
            items={activeItems}
            learned={learned}
            onToggle={toggleLearned}
          />
        )}
        {mode === "list" && (
          <PatternList level={activeLevel} learned={learned} onToggle={toggleLearned} />
        )}
        {mode === "quiz" && (
          <PatternQuiz
            key={activeLevel.id}
            items={activeItems}
            learned={learned}
            onLearn={toggleLearned}
            onBack={() => setMode("cards")}
          />
        )}
      </main>

      {toast && (
        <div className={`sent-toast ${toast.tone}`} role="status" aria-live="polite">
          {toast.text}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------- flashcards -- */
function CardDeck({ items, learned, onToggle }) {
  const [index, setIndex] = useState(0);
  const [order, setOrder] = useState(() => items.map((item) => item.key));
  const [flipped, setFlipped] = useState(false);

  const byKey = useMemo(() => {
    const map = new Map();
    items.forEach((item) => map.set(item.key, item));
    return map;
  }, [items]);

  const deck = order.map((key) => byKey.get(key)).filter(Boolean);
  const safeIndex = deck.length ? Math.min(index, deck.length - 1) : 0;
  const item = deck[safeIndex];
  const isLearned = item ? Boolean(learned[item.key]) : false;

  const go = (delta) => {
    if (!deck.length) return;
    setFlipped(false);
    setIndex((current) => (current + delta + deck.length) % deck.length);
  };

  const reshuffle = () => {
    setOrder(shuffle(items.map((entry) => entry.key)));
    setIndex(0);
    setFlipped(false);
  };

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "ArrowRight") go(1);
      if (event.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!item) {
    return <p className="sent-empty">Cấp độ này chưa có dữ liệu mẫu câu.</p>;
  }

  return (
    <section className="sent-deck" aria-label="Thẻ học cấu trúc câu">
      <div className="sent-deck-top">
        <span className="sent-deck-counter">
          {safeIndex + 1} / {deck.length}
        </span>
        <span className="sent-deck-group">
          {item.group_emoji} {item.group}
        </span>
        <button type="button" className="sent-btn sent-btn-ghost" onClick={reshuffle}>
          🔀 Xáo trộn
        </button>
      </div>

      <div
        className={`sent-card${flipped ? " flipped" : ""}${isLearned ? " learned" : ""}`}
        onClick={() => setFlipped((value) => !value)}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setFlipped((value) => !value);
          }
        }}
        aria-label={`Thẻ mẫu câu ${item.pattern}. Nhấn để ${flipped ? "ẩn" : "xem"} chi tiết.`}
        aria-expanded={flipped}
      >
        <span className="sent-card-level">
          {item.level_label} · {item.group_emoji} {item.group}
        </span>
        <span className="sent-card-pattern" lang="ja">
          {item.pattern}
        </span>
        {flipped && (
          <div className="sent-card-detail">
            <p className="sent-card-meaning">{item.meaning}</p>
            <p className="sent-detail-row">
              <strong>Cấu tạo:</strong> <span lang="ja">{item.formation}</span>
            </p>
            <p className="sent-detail-row">
              <strong>Cách dùng:</strong> {item.usage}
            </p>
            <div className="sent-card-example">
              <p lang="ja">{item.example_jp}</p>
              <p className="sent-reading">{item.example_reading}</p>
              <p className="sent-meaning">{item.example_meaning}</p>
            </div>
          </div>
        )}
        <span className="sent-card-tap">
          {flipped ? "Nhấn để ẩn" : "Nhấn để xem chi tiết"}
        </span>
        {isLearned && (
          <span className="sent-card-badge" aria-label="Đã nhớ">
            ✓
          </span>
        )}
      </div>

      <div className="sent-deck-actions">
        <button type="button" className="sent-btn" onClick={() => go(-1)}>
          ← Trước
        </button>
        <button
          type="button"
          className="sent-btn sent-btn-speak"
          onClick={() => speakJapanese(item.example_jp)}
        >
          🔊 Nghe ví dụ
        </button>
        <button
          type="button"
          className={`sent-btn ${isLearned ? "sent-btn-done" : "sent-btn-primary"}`}
          onClick={() => onToggle(item.key)}
        >
          {isLearned ? "✓ Đã nhớ" : "Đánh dấu đã nhớ"}
        </button>
        <button type="button" className="sent-btn" onClick={() => go(1)}>
          Sau →
        </button>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- list ---- */
function PatternList({ level, learned, onToggle }) {
  return (
    <section className="sent-list" aria-label="Danh sách mẫu câu">
      {level.groups.map((group) => (
        <div key={group.id} className="sent-grid-group">
          <div className="sent-group-head">
            <h2>
              {group.emoji} {group.title}{" "}
              <span>
                {group.items.filter((item) => learned[item.key]).length}/{group.items.length}
              </span>
            </h2>
            <p>💡 {group.tip}</p>
          </div>
          <div className="sent-grid">
            {group.items.map((item) => {
              const isLearned = Boolean(learned[item.key]);
              return (
                <article
                  key={item.key}
                  className={`sent-pattern-card${isLearned ? " learned" : ""}`}
                >
                  <div className="sent-pattern-head">
                    <div>
                      <p className="sent-pattern-name" lang="ja">
                        {item.pattern}
                      </p>
                      <p className="sent-pattern-meaning">{item.meaning}</p>
                    </div>
                    <button
                      type="button"
                      className="sent-tile-check"
                      onClick={() => onToggle(item.key)}
                      aria-pressed={isLearned}
                      aria-label={
                        isLearned
                          ? `Bỏ đánh dấu ${item.pattern}`
                          : `Đánh dấu đã nhớ ${item.pattern}`
                      }
                    >
                      {isLearned ? "✓" : "+"}
                    </button>
                  </div>
                  <div className="sent-pattern-body">
                    <p>
                      <strong>Cấu tạo:</strong> <span lang="ja">{item.formation}</span>
                    </p>
                    <p>
                      <strong>Cách dùng:</strong> {item.usage}
                    </p>
                    <div className="sent-card-example">
                      <p lang="ja">{item.example_jp}</p>
                      <p className="sent-reading">{item.example_reading}</p>
                      <p className="sent-meaning">{item.example_meaning}</p>
                    </div>
                  </div>
                  <div className="sent-pattern-actions">
                    <button
                      type="button"
                      className="sent-btn sent-btn-speak"
                      onClick={() => speakJapanese(item.example_jp)}
                    >
                      🔊 Nghe ví dụ
                    </button>
                    <button
                      type="button"
                      className={`sent-btn ${isLearned ? "sent-btn-done" : "sent-btn-primary"}`}
                      onClick={() => onToggle(item.key)}
                    >
                      {isLearned ? "✓ Đã nhớ" : "Đánh dấu đã nhớ"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
}

/* --------------------------------------------------------------- quiz ---- */
function PatternQuiz({ items, learned, onLearn, onBack }) {
  const [questions, setQuestions] = useState(() => buildQuestions(items));
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  if (!questions.length) {
    return <p className="sent-empty">Cấp độ này chưa có dữ liệu để luyện tập.</p>;
  }

  const question = questions[index];

  const choose = (option) => {
    if (picked !== null) return;
    setPicked(option);
    if (option === question.answer) {
      setScore((value) => value + 1);
    }
  };

  const next = () => {
    if (index + 1 >= questions.length) {
      setDone(true);
      return;
    }
    setIndex((value) => value + 1);
    setPicked(null);
  };

  const restart = () => {
    setQuestions(buildQuestions(items));
    setIndex(0);
    setPicked(null);
    setScore(0);
    setDone(false);
  };

  if (done) {
    const stars = starsFor(score, questions.length);
    return (
      <section className="sent-quiz sent-quiz-done">
        <span className="sent-quiz-stars" aria-hidden="true">
          {stars > 0 ? "⭐".repeat(stars) : "🌱"}
        </span>
        <h2>
          Bé đúng {score}/{questions.length} câu!
        </h2>
        <p>
          {score === questions.length
            ? "Tuyệt vời, bé nắm hết cấu trúc cấp độ này rồi! 🎉"
            : score >= questions.length * 0.7
              ? "Giỏi lắm! Luyện thêm một vòng nữa nhé."
              : "Không sao đâu, xem lại thẻ học rồi thử lại nhé!"}
        </p>
        <div className="sent-quiz-actions">
          <button type="button" className="sent-btn sent-btn-primary" onClick={restart}>
            🔁 Làm lại
          </button>
          <button type="button" className="sent-btn" onClick={onBack}>
            🃏 Về thẻ học
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="sent-quiz" aria-label="Luyện tập cấu trúc câu">
      <div className="sent-quiz-head">
        <span>
          Câu {index + 1}/{questions.length}
        </span>
        <span>⭐ {score} điểm</span>
      </div>
      <div className="sent-quiz-prompt">
        {question.display && (
          <span className="sent-quiz-display" lang="ja">
            {question.display}
          </span>
        )}
        <p>{question.prompt}</p>
      </div>
      <div className="sent-quiz-options">
        {question.options.map((option) => {
          let state = "";
          if (picked !== null) {
            if (option === question.answer) state = "correct";
            else if (option === picked) state = "wrong";
          }
          return (
            <button
              key={option}
              type="button"
              className={`sent-option ${state}`}
              onClick={() => choose(option)}
              disabled={picked !== null}
              lang={question.kind === "meaning" ? undefined : "ja"}
            >
              {option}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className="sent-quiz-feedback" role="status">
          {picked === question.answer ? (
            <p className="good">🎉 Chính xác!</p>
          ) : (
            <p className="bad">
              Chưa đúng. Đáp án đúng là <strong>{question.answer}</strong>.
            </p>
          )}
          <p className="sent-quiz-explain">
            <strong>
              <span lang="ja">{question.item.pattern}</span>
            </strong>{" "}
            — {question.item.meaning}. {question.item.usage}
          </p>
          <p className="sent-quiz-example">
            <span lang="ja">
              {question.item.example_jp} ({question.item.example_reading})
            </span>{" "}
            <small>— {question.item.example_meaning}</small>
          </p>
          <div className="sent-quiz-actions">
            {!learned[question.item.key] && (
              <button
                type="button"
                className="sent-btn"
                onClick={() => onLearn(question.item.key)}
              >
                ✓ Đánh dấu đã nhớ
              </button>
            )}
            <button type="button" className="sent-btn sent-btn-primary" onClick={next}>
              {index + 1 >= questions.length ? "Xem kết quả →" : "Câu tiếp →"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
