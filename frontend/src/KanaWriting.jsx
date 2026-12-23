import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const BRUSH_COLORS = [
  { id: "ink", label: "Mực đen", value: "#2b2d55" },
  { id: "pink", label: "Hồng", value: "#ff6b81" },
  { id: "blue", label: "Xanh dương", value: "#4d96ff" },
  { id: "green", label: "Xanh lá", value: "#38b000" },
  { id: "orange", label: "Cam", value: "#ff9f43" },
  { id: "rainbow", label: "Cầu vồng", value: "rainbow" },
];

const BRUSH_SIZES = [
  { id: "thin", label: "Mảnh", value: 0.02 },
  { id: "medium", label: "Vừa", value: 0.03 },
  { id: "thick", label: "Đậm", value: 0.042 },
];

const KANA_FONT = '"Yu Gothic", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Meiryo", sans-serif';
const CONFETTI_COLORS = ["#c8443b", "#e07a56", "#2f5d62", "#f2b134", "#6a4cae", "#4d96ff", "#38b000", "#ff6b81"];

function speakJapanese(text) {
  if (!text || typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "ja-JP";
    utterance.rate = 0.75;
    window.speechSynthesis.speak(utterance);
  } catch {
    /* Speech is a bonus; ignore browsers without support. */
  }
}

function speakTextFor(item, tab) {
  if (!item) return "";
  return tab === "kanji" ? item.example?.word || item.char : item.char;
}

function resolveStrokeColor(color, strokeIndex, pointIndex) {
  if (color !== "rainbow") return color;
  return `hsl(${(strokeIndex * 53 + pointIndex * 4) % 360} 90% 55%)`;
}

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function drawAllStrokes(canvas, strokes) {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  ctx.save();
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  ctx.clearRect(0, 0, rect.width, rect.height);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  strokes.forEach((stroke, strokeIndex) => {
    const points = stroke.points;
    if (!points || !points.length) return;
    const lineWidth = Math.max(3, stroke.size * rect.width);
    if (points.length === 1) {
      const point = points[0];
      ctx.fillStyle = resolveStrokeColor(stroke.color, strokeIndex, 0);
      ctx.beginPath();
      ctx.arc(point.x * rect.width, point.y * rect.height, lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    for (let i = 1; i < points.length; i += 1) {
      const prev = points[i - 1];
      const curr = points[i];
      ctx.strokeStyle = resolveStrokeColor(stroke.color, strokeIndex, i);
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      ctx.moveTo(prev.x * rect.width, prev.y * rect.height);
      ctx.lineTo(curr.x * rect.width, curr.y * rect.height);
      ctx.stroke();
    }
  });
  ctx.restore();
}

function drawDot(canvas, stroke, point, strokeIndex) {
  const rect = canvas.getBoundingClientRect();
  const ctx = canvas.getContext("2d");
  if (!ctx || !rect.width) return;
  const lineWidth = Math.max(3, stroke.size * rect.width);
  ctx.save();
  ctx.setTransform(canvas.width / rect.width, 0, 0, canvas.height / rect.height, 0, 0);
  ctx.fillStyle = resolveStrokeColor(stroke.color, strokeIndex, 0);
  ctx.beginPath();
  ctx.arc(point.x * rect.width, point.y * rect.height, lineWidth / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSegment(canvas, stroke, from, to, strokeIndex, pointIndex) {
  const rect = canvas.getBoundingClientRect();
  const ctx = canvas.getContext("2d");
  if (!ctx || !rect.width) return;
  const lineWidth = Math.max(3, stroke.size * rect.width);
  ctx.save();
  ctx.setTransform(canvas.width / rect.width, 0, 0, canvas.height / rect.height, 0, 0);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = resolveStrokeColor(stroke.color, strokeIndex, pointIndex);
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.moveTo(from.x * rect.width, from.y * rect.height);
  ctx.lineTo(to.x * rect.width, to.y * rect.height);
  ctx.stroke();
  ctx.restore();
}

/* --------------------------------------------------------- confetti ------ */
function WriteConfetti({ burst }) {
  const [pieces, setPieces] = useState([]);

  useEffect(() => {
    if (!burst) return undefined;
    const items = Array.from({ length: 36 }, (_, i) => ({
      id: `${burst}-${i}`,
      left: Math.random() * 100,
      delay: Math.random() * 0.2,
      duration: 1.5 + Math.random() * 1.1,
      drift: Math.round((Math.random() - 0.5) * 200),
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      size: 6 + Math.random() * 8,
      spin: Math.round(Math.random() * 640 - 320),
    }));
    setPieces(items);
    const timer = setTimeout(() => setPieces([]), 3200);
    return () => clearTimeout(timer);
  }, [burst]);

  if (!pieces.length) return null;
  return (
    <div className="kana-write-confetti" aria-hidden="true">
      {pieces.map((piece) => (
        <span
          key={piece.id}
          style={{
            left: `${piece.left}%`,
            animationDelay: `${piece.delay}s`,
            animationDuration: `${piece.duration}s`,
            "--drift": `${piece.drift}px`,
            "--spin": `${piece.spin}deg`,
            background: piece.color,
            width: `${piece.size}px`,
            height: `${piece.size * 1.4}px`,
          }}
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------ component -- */
export default function KanaWriting({ items, tab, learned, onToggle, onToast }) {
  const [index, setIndex] = useState(0);
  const [strokes, setStrokes] = useState([]);
  const [brushColor, setBrushColor] = useState("ink");
  const [brushSizeId, setBrushSizeId] = useState("medium");
  const [guideVisible, setGuideVisible] = useState(true);
  const [message, setMessage] = useState("");
  const [burst, setBurst] = useState(0);

  const canvasRef = useRef(null);
  const boardRef = useRef(null);
  const activeStrokeRef = useRef(null);
  const drawingRef = useRef(false);
  const strokesRef = useRef(strokes);
  const activeButtonRef = useRef(null);

  strokesRef.current = strokes;

  const safeIndex = items.length ? Math.min(index, items.length - 1) : 0;
  const item = items[safeIndex];
  const itemKey = item?.key || "";
  const isLearned = Boolean(item && learned[item.key]);
  const brushSize = useMemo(
    () => (BRUSH_SIZES.find((entry) => entry.id === brushSizeId) || BRUSH_SIZES[1]).value,
    [brushSizeId]
  );
  const palette = useMemo(
    () => BRUSH_COLORS.find((entry) => entry.id === brushColor) || BRUSH_COLORS[0],
    [brushColor]
  );

  /* Keep canvas bitmap in sync with its CSS box and redraw committed strokes. */
  useEffect(() => {
    const canvas = canvasRef.current;
    const board = boardRef.current;
    if (!canvas || !board) return undefined;
    const resize = () => {
      const rect = board.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      drawAllStrokes(canvas, strokesRef.current);
    };
    resize();
    let observer;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(resize);
      observer.observe(board);
    }
    window.addEventListener("resize", resize);
    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, []);

  /* Redraw whenever committed strokes change (new stroke, undo, clear). */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) drawAllStrokes(canvas, strokes);
  }, [strokes]);

  /* Reset the board when the selected character changes. */
  useEffect(() => {
    drawingRef.current = false;
    activeStrokeRef.current = null;
    strokesRef.current = [];
    setStrokes([]);
    setMessage("");
    const canvas = canvasRef.current;
    if (canvas) drawAllStrokes(canvas, []);
  }, [itemKey]);

  /* Clear the celebration message after a few seconds. */
  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(""), 4200);
    return () => clearTimeout(timer);
  }, [message]);

  /* Keep the active character visible in the horizontal picker. */
  useEffect(() => {
    if (activeButtonRef.current && typeof activeButtonRef.current.scrollIntoView === "function") {
      activeButtonRef.current.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [safeIndex]);

  const pointFromEvent = useCallback((event) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: clamp01((event.clientX - rect.left) / rect.width),
      y: clamp01((event.clientY - rect.top) / rect.height),
    };
  }, []);

  const handlePointerDown = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const point = pointFromEvent(event);
    if (!point) return;
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      /* Pointer capture is optional. */
    }
    const stroke = { color: brushColor, size: brushSize, points: [point] };
    activeStrokeRef.current = stroke;
    drawingRef.current = true;
    setMessage("");
    drawDot(canvas, stroke, point, strokesRef.current.length);
  };

  const handlePointerMove = (event) => {
    if (!drawingRef.current) return;
    event.preventDefault();
    const stroke = activeStrokeRef.current;
    const canvas = canvasRef.current;
    if (!stroke || !canvas) return;
    const point = pointFromEvent(event);
    if (!point) return;
    const prev = stroke.points[stroke.points.length - 1];
    if (!prev) return;
    const dx = point.x - prev.x;
    const dy = point.y - prev.y;
    if (dx * dx + dy * dy < 0.000004) return;
    stroke.points.push(point);
    drawSegment(canvas, stroke, prev, point, strokesRef.current.length, stroke.points.length - 1);
  };

  const endStroke = (event) => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const canvas = canvasRef.current;
    if (canvas && event?.pointerId !== undefined) {
      try {
        canvas.releasePointerCapture(event.pointerId);
      } catch {
        /* Ignore release errors. */
      }
    }
    const stroke = activeStrokeRef.current;
    activeStrokeRef.current = null;
    if (!stroke || !stroke.points.length) return;
    const next = [...strokesRef.current, stroke];
    strokesRef.current = next;
    setStrokes(next);
  };

  const undoStroke = () => {
    if (!strokes.length) return;
    setStrokes((prev) => prev.slice(0, -1));
    setMessage("");
  };

  const clearBoard = () => {
    drawingRef.current = false;
    activeStrokeRef.current = null;
    strokesRef.current = [];
    setStrokes([]);
    setMessage("");
  };

  const handleSpeak = (text) => {
    if (text) speakJapanese(text);
  };

  const selectIndex = (nextIndex) => {
    if (!items.length) return;
    const normalized = ((nextIndex % items.length) + items.length) % items.length;
    setIndex(normalized);
    setMessage("");
    setBurst(0);
    speakJapanese(speakTextFor(items[normalized], tab));
  };

  const handleFinish = () => {
    if (!item) return;
    if (!strokes.length) {
      if (onToast) onToast({ tone: "bad", text: "Bé hãy viết vài nét trước nhé! ✏️" });
      return;
    }
    setBurst((value) => value + 1);
    setMessage(`Tuyệt vời! Bé viết chữ ${item.char} đẹp quá! ✨`);
    speakJapanese("すごい！じょうず！");
    if (!isLearned) onToggle(item.key);
  };

  const handleToggleGuide = () => {
    setGuideVisible((value) => !value);
  };

  if (!item) {
    return <p className="kana-empty">Bảng chữ này chưa có dữ liệu để luyện viết.</p>;
  }

  const groupLabel = tab === "kanji" ? item.groupTitle : item.group;
  const mainLabel = tab === "kanji" ? item.meaning : item.romaji;
  const speakText = speakTextFor(item, tab);

  return (
    <section className="kana-writing" aria-label="Luyện viết chữ">
      <div className="kana-write-card">
        <header className="kana-write-head">
          <div className="kana-write-title">
            <span className="kana-write-badge" lang="ja" aria-hidden="true">
              {item.char}
            </span>
            <div>
              <strong>
                {mainLabel} <span lang="ja">{item.char}</span>
              </strong>
              <p>
                {groupLabel}
                {tab === "kanji"
                  ? ` · ${item.strokes} nét`
                  : ` · ${item.kind === "dakuon" ? "Chữ có dấu" : "Chữ cơ bản"}`}
              </p>
            </div>
          </div>
          <div className="kana-write-head-actions">
            <button
              type="button"
              className="kana-btn kana-btn-speak"
              onClick={() => handleSpeak(speakText)}
            >
              🔊 Nghe mẫu
            </button>
            <button
              type="button"
              className={`kana-btn ${isLearned ? "kana-btn-done" : "kana-btn-primary"}`}
              onClick={() => onToggle(item.key)}
            >
              {isLearned ? "✓ Đã nhớ" : "Đánh dấu đã nhớ"}
            </button>
          </div>
        </header>

        <div className="kana-write-layout">
          <div className="kana-write-board-col">
            <div className="kana-write-board-wrap">
              <div className="kana-write-board" ref={boardRef}>
                <svg
                  className={`kana-write-guide${guideVisible ? "" : " is-hidden"}`}
                  viewBox="0 0 100 100"
                  aria-hidden="true"
                  focusable="false"
                >
                  <text
                    x="50"
                    y="51"
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize="76"
                    fontWeight="700"
                    fill="rgba(200, 68, 59, 0.1)"
                    stroke="rgba(200, 68, 59, 0.42)"
                    strokeWidth="0.9"
                    strokeDasharray="3 2.4"
                    strokeLinecap="round"
                    style={{ fontFamily: KANA_FONT }}
                  >
                    {item.char}
                  </text>
                </svg>
                <canvas
                  ref={canvasRef}
                  className="kana-write-canvas"
                  aria-label={`Bảng luyện viết chữ ${item.char}`}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={endStroke}
                  onPointerCancel={endStroke}
                  onLostPointerCapture={endStroke}
                />
              </div>
              {!guideVisible && (
                <p className="kana-write-challenge" role="status">
                  🙈 Đã ẩn chữ mẫu — bé thử tự viết nhé!
                </p>
              )}
            </div>

            <div className="kana-write-board-nav">
              <button type="button" className="kana-btn" onClick={() => selectIndex(safeIndex - 1)}>
                ← Chữ trước
              </button>
              <span className="kana-write-counter">
                {safeIndex + 1} / {items.length}
              </span>
              <button type="button" className="kana-btn" onClick={() => selectIndex(safeIndex + 1)}>
                Chữ sau →
              </button>
            </div>
          </div>

          <aside className="kana-write-panel" aria-label="Công cụ luyện viết">
            {tab === "kanji" && item.example && (
              <div className="kana-write-example">
                <span>Ví dụ</span>
                <strong lang="ja">{item.example.word}</strong>
                <small>
                  {item.example.reading} · {item.example.meaning}
                </small>
              </div>
            )}

            <div className="kana-write-block">
              <span className="kana-write-label">Chữ mẫu</span>
              <button
                type="button"
                className={`kana-write-toggle ${guideVisible ? "is-on" : ""}`}
                aria-pressed={guideVisible}
                onClick={handleToggleGuide}
              >
                {guideVisible ? "👁️ Đang hiện chữ mẫu" : "🙈 Đang ẩn chữ mẫu"}
              </button>
            </div>

            <div className="kana-write-block">
              <span className="kana-write-label">Màu bút</span>
              <div className="kana-write-colors" role="group" aria-label="Chọn màu bút">
                {BRUSH_COLORS.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    className={`kana-color-dot ${entry.id === "rainbow" ? "is-rainbow" : ""} ${
                      brushColor === entry.id ? "is-active" : ""
                    }`}
                    style={entry.id === "rainbow" ? undefined : { "--dot": entry.value }}
                    aria-label={entry.label}
                    aria-pressed={brushColor === entry.id}
                    title={entry.label}
                    onClick={() => setBrushColor(entry.id)}
                  />
                ))}
              </div>
            </div>

            <div className="kana-write-block">
              <span className="kana-write-label">Cỡ nét</span>
              <div className="kana-write-sizes" role="group" aria-label="Chọn cỡ nét">
                {BRUSH_SIZES.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    className={brushSizeId === entry.id ? "is-active" : ""}
                    aria-pressed={brushSizeId === entry.id}
                    onClick={() => setBrushSizeId(entry.id)}
                  >
                    {entry.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="kana-write-block">
              <div className="kana-write-actions">
                <button
                  type="button"
                  className="kana-btn"
                  onClick={undoStroke}
                  disabled={!strokes.length}
                >
                  ↩️ Hoàn tác
                </button>
                <button
                  type="button"
                  className="kana-btn"
                  onClick={clearBoard}
                  disabled={!strokes.length}
                >
                  🧽 Xóa bảng
                </button>
              </div>
              <button type="button" className="kana-write-finish" onClick={handleFinish}>
                🎉 Bé viết xong rồi!
              </button>
              <p className="kana-write-tip">
                Bé dùng ngón tay hoặc chuột đồ theo chữ mẫu trong ô vuông nhé!
              </p>
            </div>

            {message && (
              <p className="kana-write-message" role="status">
                {message}
              </p>
            )}
          </aside>
        </div>

        <div className="kana-write-picker">
          <div className="kana-write-picker-head">
            <span>
              Chọn chữ để luyện viết · <strong>{groupLabel}</strong>
            </span>
            <span>{palette.label}</span>
          </div>
          <div className="kana-write-strip" role="group" aria-label="Chọn chữ cần luyện viết">
            {items.map((entry, entryIndex) => {
              const active = entryIndex === safeIndex;
              const done = Boolean(learned[entry.key]);
              return (
                <button
                  key={entry.key}
                  type="button"
                  ref={active ? activeButtonRef : undefined}
                  className={`kana-write-char ${active ? "is-active" : ""} ${done ? "is-learned" : ""}`}
                  aria-pressed={active}
                  aria-label={`Luyện viết ${entry.char}${done ? ", đã nhớ" : ""}`}
                  onClick={() => selectIndex(entryIndex)}
                >
                  <span lang="ja">{entry.char}</span>
                  {done && <i aria-hidden="true">✓</i>}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <WriteConfetti burst={burst} />
    </section>
  );
}
