import { useCallback, useEffect, useMemo, useState } from "react";
import KanaWriting from "./KanaWriting.jsx";

const TOKEN_KEY = "jpnl_token";
const API = "/api";

const TABS = [
  { id: "hiragana", label: "Hiragana", jp: "ひらがな", sample: "あ", hint: "Chữ mềm dùng cho từ tiếng Nhật" },
  { id: "katakana", label: "Katakana", jp: "カタカナ", sample: "ア", hint: "Chữ cứng dùng cho từ ngoại lai" },
  { id: "kanji", label: "Kanji", jp: "漢字", sample: "日", hint: "100 chữ Hán tự N5 theo chủ đề" },
];

const MODES = [
  { id: "cards", label: "Thẻ học", emoji: "🃏" },
  { id: "grid", label: "Bảng chữ", emoji: "🔤" },
  { id: "write", label: "Luyện viết", emoji: "✍️" },
  { id: "quiz", label: "Luyện tập", emoji: "🎯" },
];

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

function flattenKana(script, scriptData) {
  const items = [];
  scriptData.groups.forEach((group) => {
    group.items.forEach((entry) => {
      items.push({
        key: `${script}:${entry.char}`,
        char: entry.char,
        romaji: entry.romaji,
        group: group.name,
        kind: group.kind,
        script,
      });
    });
  });
  return { ...scriptData, items };
}

function flattenKanji(payload) {
  const items = [];
  payload.groups.forEach((group) => {
    group.items.forEach((entry) => {
      items.push({
        ...entry,
        groupTitle: group.title,
        groupEmoji: group.emoji,
      });
    });
  });
  return { ...payload, items };
}

function buildQuestions(items, tab) {
  const picked = shuffle(items).slice(0, Math.min(10, items.length));
  const answerOf = (item) => (tab === "kanji" ? item.meaning : item.romaji);
  const pool = [...new Set(items.map(answerOf))];
  return picked.map((item) => {
    const answer = answerOf(item);
    const distractors = shuffle(pool.filter((option) => option !== answer)).slice(0, 3);
    return {
      item,
      answer,
      options: shuffle([answer, ...distractors]),
    };
  });
}

/* ------------------------------------------------------------- page ----- */
export default function KanaKanji() {
  const [status, setStatus] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [kana, setKana] = useState(null);
  const [kanji, setKanji] = useState(null);
  const [learned, setLearned] = useState({});
  const [tab, setTab] = useState("hiragana");
  const [mode, setMode] = useState("cards");
  const [toast, setToast] = useState(null);

  useEffect(() => {
    document.title = "Kana & Kanji – JPNL";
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
        const [kanaRes, kanjiRes, progressRes] = await Promise.all([
          apiFetch("/kana"),
          apiFetch("/kanji"),
          apiFetch("/kana/progress"),
        ]);
        if (!kanaRes.ok || !kanjiRes.ok || !progressRes.ok) {
          throw new Error(`HTTP ${kanaRes.status}/${kanjiRes.status}/${progressRes.status}`);
        }
        const [kanaJson, kanjiJson, progressJson] = await Promise.all([
          kanaRes.json(),
          kanjiRes.json(),
          progressRes.json(),
        ]);
        if (cancelled) return;
        setKana({
          hiragana: flattenKana("hiragana", kanaJson.scripts.hiragana),
          katakana: flattenKana("katakana", kanaJson.scripts.katakana),
        });
        setKanji(flattenKanji(kanjiJson));
        const map = {};
        (progressJson.learned || []).forEach((key) => {
          map[key] = true;
        });
        setLearned(map);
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

  const items = useMemo(() => {
    if (!kana || !kanji) return [];
    if (tab === "kanji") return kanji.items;
    return kana[tab]?.items || [];
  }, [kana, kanji, tab]);

  const counts = useMemo(() => {
    const result = {
      hiragana: { learned: 0, total: kana?.hiragana?.items.length || 0 },
      katakana: { learned: 0, total: kana?.katakana?.items.length || 0 },
      kanji: { learned: 0, total: kanji?.items.length || 0 },
    };
    Object.keys(learned).forEach((key) => {
      if (!learned[key]) return;
      const script = key.split(":", 1)[0];
      if (result[script]) result[script].learned += 1;
    });
    return result;
  }, [kana, kanji, learned]);

  const toggleLearned = useCallback(
    async (key) => {
      const next = !learned[key];
      setLearned((prev) => ({ ...prev, [key]: next }));
      try {
        const res = await apiFetch("/kana/progress", {
          method: "POST",
          body: JSON.stringify({ key, learned: next }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
      } catch {
        setLearned((prev) => ({ ...prev, [key]: !next }));
        setToast({ tone: "bad", text: "Chưa lưu được, bé thử lại nhé!" });
      }
    },
    [learned]
  );

  if (status === "loading") {
    return (
      <div className="kana-app kana-center">
        <div className="kana-loader" role="status">
          Đang mở vườn chữ cái… 🌸
        </div>
      </div>
    );
  }

  if (status === "auth") {
    return (
      <div className="kana-app kana-center">
        <section className="kana-panel kana-auth-card">
          <span className="kana-auth-emoji" aria-hidden="true">
            🔐
          </span>
          <h1>Bé cần đăng nhập</h1>
          <p>Đăng nhập để lưu tiến độ học Kana và Kanji của bé nhé!</p>
          <a className="kana-btn kana-btn-primary" href="/">
            Về trang đăng nhập
          </a>
        </section>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="kana-app kana-center">
        <section className="kana-panel kana-auth-card">
          <span className="kana-auth-emoji" aria-hidden="true">
            😵
          </span>
          <h1>Không tải được dữ liệu</h1>
          <p>{errorMessage}</p>
          <a className="kana-btn kana-btn-primary" href="/kana">
            Thử lại
          </a>
        </section>
      </div>
    );
  }

  const activeTab = TABS.find((entry) => entry.id === tab);
  const totalLearned = counts.hiragana.learned + counts.katakana.learned + counts.kanji.learned;
  const totalItems = counts.hiragana.total + counts.katakana.total + counts.kanji.total;

  return (
    <div className="kana-app">
      <header className="kana-hero">
        <div className="kana-hero-inner">
          <a className="kana-back" href="/">
            ← Về lộ trình
          </a>
          <div className="kana-hero-title">
            <span className="kana-hero-mark" aria-hidden="true">
              あ
            </span>
            <div>
              <h1>Học bảng chữ cái &amp; Kanji</h1>
              <p>
                Hiragana · Katakana · 100 chữ Kanji N5 — nghe, nhìn, luyện viết và
                đánh dấu chữ bé đã nhớ.
              </p>
            </div>
          </div>
          <div className="kana-hero-score" aria-label="Tiến độ tổng">
            <strong>{totalLearned}</strong>
            <span>/ {totalItems} chữ đã nhớ</span>
          </div>
        </div>
      </header>

      <main className="kana-main">
        <section className="kana-stats" aria-label="Tiến độ từng bảng">
          {TABS.map((entry) => {
            const stat = counts[entry.id];
            const percent = stat.total ? Math.round((stat.learned * 100) / stat.total) : 0;
            return (
              <button
                key={entry.id}
                type="button"
                className={`kana-stat${tab === entry.id ? " active" : ""}`}
                onClick={() => setTab(entry.id)}
              >
                <span className="kana-stat-sample" aria-hidden="true">
                  {entry.sample}
                </span>
                <span className="kana-stat-body">
                  <span className="kana-stat-name">
                    {entry.label} <em>{entry.jp}</em>
                  </span>
                  <span className="kana-stat-bar">
                    <span style={{ width: `${percent}%` }} />
                  </span>
                  <span className="kana-stat-count">
                    {stat.learned}/{stat.total} chữ · {percent}%
                  </span>
                </span>
              </button>
            );
          })}
        </section>

        <div className="kana-toolbar">
          <div className="kana-tabs" role="tablist" aria-label="Chọn bảng chữ">
            {TABS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                role="tab"
                aria-selected={tab === entry.id}
                className={tab === entry.id ? "active" : ""}
                onClick={() => setTab(entry.id)}
              >
                {entry.label}
              </button>
            ))}
          </div>
          <div className="kana-modes" role="group" aria-label="Chọn cách học">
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

        <p className="kana-hint">
          <span aria-hidden="true">{activeTab.sample}</span> {activeTab.hint}
        </p>

        {mode === "cards" && (
          <CardDeck
            key={tab}
            items={items}
            tab={tab}
            learned={learned}
            onToggle={toggleLearned}
          />
        )}
        {mode === "grid" && (
          <CharGrid
            key={tab}
            items={items}
            tab={tab}
            learned={learned}
            onToggle={toggleLearned}
          />
        )}
        {mode === "write" && (
          <KanaWriting
            key={tab}
            items={items}
            tab={tab}
            learned={learned}
            onToggle={toggleLearned}
            onToast={setToast}
          />
        )}
        {mode === "quiz" && (
          <Quiz
            key={tab}
            items={items}
            tab={tab}
            learned={learned}
            onLearn={toggleLearned}
          />
        )}
      </main>

      {toast && (
        <div className={`kana-toast ${toast.tone}`} role="status" aria-live="polite">
          {toast.text}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------- flashcards -- */
function CardDeck({ items, tab, learned, onToggle }) {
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
    setOrder(shuffle(items.map((item) => item.key)));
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
    return <p className="kana-empty">Bảng chữ này chưa có dữ liệu.</p>;
  }

  const speakText = tab === "kanji" ? item.example?.word || item.char : item.char;

  return (
    <section className="kana-deck" aria-label="Thẻ học">
      <div className="kana-deck-top">
        <span className="kana-deck-counter">
          {safeIndex + 1} / {deck.length}
        </span>
        <span className="kana-deck-group">{tab === "kanji" ? item.groupTitle : item.group}</span>
        <button type="button" className="kana-btn kana-btn-ghost" onClick={reshuffle}>
          🔀 Xáo trộn
        </button>
      </div>

      <div
        className={`kana-card${flipped ? " flipped" : ""}${isLearned ? " learned" : ""}`}
        onClick={() => setFlipped((value) => !value)}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setFlipped((value) => !value);
          }
        }}
        aria-label={`Thẻ chữ ${item.char}. Nhấn để ${flipped ? "ẩn" : "xem"} thông tin.`}
        aria-expanded={flipped}
      >
        <span className="kana-card-char" lang="ja">
          {item.char}
        </span>
        {flipped &&
          (tab === "kanji" ? (
            <div className="kana-card-detail">
              <p className="kana-card-main">{item.meaning}</p>
              <p>
                <strong>Âm On:</strong> {item.on || "—"}
              </p>
              <p>
                <strong>Âm Kun:</strong> {item.kun || "—"}
              </p>
              <p>
                <strong>Số nét:</strong> {item.strokes}
              </p>
              {item.example && (
                <p className="kana-card-example">
                  <span lang="ja">{item.example.word}</span> ({item.example.reading}) —{" "}
                  {item.example.meaning}
                </p>
              )}
            </div>
          ) : (
            <div className="kana-card-detail">
              <p className="kana-card-main">{item.romaji}</p>
              <p className="kana-card-group">{item.group}</p>
            </div>
          ))}
        <span className="kana-card-tap">
          {flipped ? "Nhấn để ẩn" : "Nhấn để xem chi tiết"}
        </span>
        {isLearned && (
          <span className="kana-card-badge" aria-label="Đã nhớ">
            ✓
          </span>
        )}
      </div>

      <div className="kana-deck-actions">
        <button type="button" className="kana-btn" onClick={() => go(-1)}>
          ← Trước
        </button>
        <button
          type="button"
          className="kana-btn kana-btn-speak"
          onClick={() => speakJapanese(speakText)}
        >
          🔊 Nghe
        </button>
        <button
          type="button"
          className={`kana-btn ${isLearned ? "kana-btn-done" : "kana-btn-primary"}`}
          onClick={() => onToggle(item.key)}
        >
          {isLearned ? "✓ Đã nhớ" : "Đánh dấu đã nhớ"}
        </button>
        <button type="button" className="kana-btn" onClick={() => go(1)}>
          Sau →
        </button>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- grid --- */
function CharGrid({ items, tab, learned, onToggle }) {
  const groups = useMemo(() => {
    const map = new Map();
    items.forEach((item) => {
      const name = tab === "kanji" ? item.groupTitle : item.group;
      if (!map.has(name)) map.set(name, []);
      map.get(name).push(item);
    });
    return [...map.entries()];
  }, [items, tab]);

  return (
    <section className="kana-grid-wrap" aria-label="Bảng chữ">
      {groups.map(([name, entries]) => (
        <div key={name} className="kana-grid-group">
          <h2>
            {name}
            <span>
              {entries.filter((entry) => learned[entry.key]).length}/{entries.length}
            </span>
          </h2>
          <div className="kana-grid">
            {entries.map((item) => {
              const isLearned = Boolean(learned[item.key]);
              return (
                <div
                  key={item.key}
                  className={`kana-tile${isLearned ? " learned" : ""}`}
                >
                  <button
                    type="button"
                    className="kana-tile-char"
                    onClick={() =>
                      speakJapanese(
                        tab === "kanji" ? item.example?.word || item.char : item.char
                      )
                    }
                    aria-label={`Nghe ${item.char}`}
                  >
                    <span lang="ja">{item.char}</span>
                    <small>{tab === "kanji" ? item.meaning : item.romaji}</small>
                  </button>
                  <button
                    type="button"
                    className="kana-tile-check"
                    onClick={() => onToggle(item.key)}
                    aria-pressed={isLearned}
                    aria-label={
                      isLearned ? `Bỏ đánh dấu ${item.char}` : `Đánh dấu đã nhớ ${item.char}`
                    }
                  >
                    {isLearned ? "✓" : "+"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
}

/* --------------------------------------------------------------- quiz --- */
function Quiz({ items, tab, learned, onLearn }) {
  const [questions, setQuestions] = useState(() => buildQuestions(items, tab));
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  if (!questions.length) {
    return <p className="kana-empty">Bảng chữ này chưa có dữ liệu để luyện tập.</p>;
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
    setQuestions(buildQuestions(items, tab));
    setIndex(0);
    setPicked(null);
    setScore(0);
    setDone(false);
  };

  if (done) {
    const stars = starsFor(score, questions.length);
    return (
      <section className="kana-quiz kana-quiz-done">
        <span className="kana-quiz-stars" aria-hidden="true">
          {stars > 0 ? "⭐".repeat(stars) : "🌱"}
        </span>
        <h2>
          Bé đúng {score}/{questions.length} câu!
        </h2>
        <p>
          {score === questions.length
            ? "Tuyệt vời, bé nhớ hết rồi! 🎉"
            : score >= questions.length * 0.7
              ? "Giỏi lắm! Luyện thêm một vòng nữa nhé."
              : "Không sao đâu, xem lại thẻ học rồi thử lại nhé!"}
        </p>
        <div className="kana-quiz-actions">
          <button type="button" className="kana-btn kana-btn-primary" onClick={restart}>
            🔁 Làm lại
          </button>
          <a className="kana-btn" href="/kana">
            Về bảng chữ
          </a>
        </div>
      </section>
    );
  }

  return (
    <section className="kana-quiz" aria-label="Luyện tập">
      <div className="kana-quiz-head">
        <span>
          Câu {index + 1}/{questions.length}
        </span>
        <span>⭐ {score} điểm</span>
      </div>
      <div className="kana-quiz-prompt">
        <span className="kana-quiz-char" lang="ja">
          {question.item.char}
        </span>
        <p>{tab === "kanji" ? "Chữ Kanji này nghĩa là gì?" : "Chữ này đọc là gì?"}</p>
      </div>
      <div className="kana-quiz-options">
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
              className={`kana-option ${state}`}
              onClick={() => choose(option)}
              disabled={picked !== null}
            >
              {option}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className="kana-quiz-feedback" role="status">
          {picked === question.answer ? (
            <p className="good">🎉 Đúng rồi!</p>
          ) : (
            <p className="bad">
              Chưa đúng. Đáp án là <strong>{question.answer}</strong>.
            </p>
          )}
          <div className="kana-quiz-actions">
            {!learned[question.item.key] && (
              <button
                type="button"
                className="kana-btn"
                onClick={() => onLearn(question.item.key)}
              >
                ✓ Đánh dấu đã nhớ
              </button>
            )}
            <button type="button" className="kana-btn kana-btn-primary" onClick={next}>
              {index + 1 >= questions.length ? "Xem kết quả →" : "Câu tiếp →"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
