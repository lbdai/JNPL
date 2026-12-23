import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const TOKEN_KEY = "jpnl_token";
const API = "/api";
const STORAGE_KEY = "vn_alpha_bet_v1";
const QUESTIONS_PER_ROUND = 10;
const VOWELS = new Set(["a", "ă", "â", "e", "ê", "i", "o", "ô", "ơ", "u", "ư", "y"]);

const MODES = [
  { id: "explore", label: "Khám phá", emoji: "🔍", color: "#ff8a3d" },
  { id: "cards", label: "Thẻ học", emoji: "🃏", color: "#4d96ff" },
  { id: "trace", label: "Tập viết", emoji: "✏️", color: "#9b5de5" },
  { id: "quiz", label: "Luyện tập", emoji: "🎯", color: "#38b000" },
];

const PALETTE = [
  { c1: "#ff6b6b", c2: "#ff9f43" },
  { c1: "#ff9f43", c2: "#ffd93d" },
  { c1: "#ffd93d", c2: "#6bcb77" },
  { c1: "#6bcb77", c2: "#4d96ff" },
  { c1: "#4d96ff", c2: "#9b5de5" },
  { c1: "#9b5de5", c2: "#f15bb5" },
  { c1: "#f15bb5", c2: "#ff8fab" },
  { c1: "#00bbf9", c2: "#00f5d4" },
  { c1: "#ff7b54", c2: "#ffb26b" },
  { c1: "#38b000", c2: "#9ef01a" },
];

const RAW_LETTERS = [
  { id: "a", upper: "A", lower: "a", sound: "a", word: "Áo", emoji: "👕", sentence: "Bé mặc áo mới đi chơi thật vui!", deco: ["✨", "🧢", "👖"] },
  { id: "ă", upper: "Ă", lower: "ă", sound: "ă", word: "Ăn", emoji: "🍚", sentence: "Bé ăn cơm ngon miệng cùng cả nhà.", deco: ["🥢", "🥄", "🍲"] },
  { id: "â", upper: "Â", lower: "â", sound: "â", word: "Ấm trà", emoji: "🫖", sentence: "Ấm trà nóng bốc khói thơm lừng.", deco: ["🍵", "💨", "☕"] },
  { id: "b", upper: "B", lower: "b", sound: "bờ", word: "Bóng", emoji: "⚽", sentence: "Bé đá bóng cùng các bạn ở sân.", deco: ["🥅", "👟", "🏃"] },
  { id: "c", upper: "C", lower: "c", sound: "cờ", word: "Cá", emoji: "🐟", sentence: "Chú cá bơi tung tăng dưới nước.", deco: ["🫧", "🌊", "🐠"] },
  { id: "d", upper: "D", lower: "d", sound: "dờ", word: "Dưa hấu", emoji: "🍉", sentence: "Miếng dưa hấu đỏ ngọt mát lịm.", deco: ["🍈", "🧊", "☀️"] },
  { id: "đ", upper: "Đ", lower: "đ", sound: "đờ", word: "Đèn lồng", emoji: "🏮", sentence: "Đèn lồng đỏ rực sáng lung linh.", deco: ["🎐", "✨", "🌙"] },
  { id: "e", upper: "E", lower: "e", sound: "e", word: "Em bé", emoji: "👶", sentence: "Em bé cười tươi thật đáng yêu!", deco: ["🍼", "🧸", "💛"] },
  { id: "ê", upper: "Ê", lower: "ê", sound: "ê", word: "Ếch", emoji: "🐸", sentence: "Chú ếch xanh kêu ộp ộp bên ao.", deco: ["🪷", "💧", "🌿"] },
  { id: "g", upper: "G", lower: "g", sound: "gờ", word: "Gà", emoji: "🐔", sentence: "Chú gà trống gáy ò ó o sáng sớm.", deco: ["🥚", "🐣", "🌾"] },
  { id: "h", upper: "H", lower: "h", sound: "hờ", word: "Hoa", emoji: "🌸", sentence: "Bông hoa hồng thơm ngát trong vườn.", deco: ["🌺", "🦋", "🌷"] },
  { id: "i", upper: "I", lower: "i", sound: "i", word: "In ảnh", emoji: "🖼️", sentence: "Bé in ảnh gia đình thật đẹp.", deco: ["📸", "🎨", "💖"] },
  { id: "k", upper: "K", lower: "k", sound: "cờ", word: "Kẹo", spokenWord: "viên kẹo", emoji: "🍬", sentence: "Viên kẹo ngọt ngào đủ màu sắc.", deco: ["🍭", "🍫", "🌈"] },
  { id: "l", upper: "L", lower: "l", sound: "lờ", word: "Lá", emoji: "🍃", sentence: "Chiếc lá xanh rung rinh trong gió.", deco: ["🌳", "🍀", "🌬️"] },
  { id: "m", upper: "M", lower: "m", sound: "mờ", word: "Mèo", emoji: "🐱", sentence: "Chú mèo con kêu meo meo đáng yêu.", deco: ["🧶", "🐾", "🐟"] },
  { id: "n", upper: "N", lower: "n", sound: "nờ", word: "Nắng", emoji: "☀️", sentence: "Ông mặt trời nắng vàng rực rỡ.", deco: ["🌻", "😎", "🌈"] },
  { id: "o", upper: "O", lower: "o", sound: "o", word: "Ong", emoji: "🐝", sentence: "Chú ong chăm chỉ hút mật hoa.", deco: ["🌼", "🍯", "🌺"] },
  { id: "ô", upper: "Ô", lower: "ô", sound: "ô", word: "Ô tô", emoji: "🚗", sentence: "Chiếc ô tô chạy vù vù trên đường.", deco: ["🛣️", "🚦", "💨"] },
  { id: "ơ", upper: "Ơ", lower: "ơ", sound: "ơ", word: "Ơi", emoji: "👋", sentence: "Ơi bạn ơi, lại đây chơi cùng mình!", deco: ["🌟", "🎈", "😄"] },
  { id: "p", upper: "P", lower: "p", sound: "pờ", word: "Pin", emoji: "🔋", sentence: "Viên pin nhỏ giúp đồ chơi chạy vui.", deco: ["🔌", "⚡", "🤖"] },
  { id: "q", upper: "Q", lower: "q", sound: "quờ", word: "Quả táo", emoji: "🍎", sentence: "Quả táo đỏ giòn ngọt bé thích lắm!", deco: ["🌳", "🧺", "😋"] },
  { id: "r", upper: "R", lower: "r", sound: "rờ", word: "Rùa", emoji: "🐢", sentence: "Chú rùa chậm rãi bò qua bãi cỏ.", deco: ["🌿", "💧", "🐌"] },
  { id: "s", upper: "S", lower: "s", sound: "sờ", word: "Sách", emoji: "📚", sentence: "Cuốn sách kể chuyện cổ tích thật hay.", deco: ["📖", "✏️", "🌟"] },
  { id: "t", upper: "T", lower: "t", sound: "tờ", word: "Tàu hỏa", emoji: "🚂", sentence: "Đoàn tàu hỏa chạy xình xịch qua núi.", deco: ["🛤️", "🚃", "⛰️"] },
  { id: "u", upper: "U", lower: "u", sound: "u", word: "Uống", emoji: "🥤", sentence: "Bé uống nước mát sau khi chơi.", deco: ["💧", "🧃", "😊"] },
  { id: "ư", upper: "Ư", lower: "ư", sound: "ư", word: "Ước mơ", emoji: "🌟", sentence: "Bé có ước mơ bay lên bầu trời!", deco: ["☁️", "🚀", "✨"] },
  { id: "v", upper: "V", lower: "v", sound: "vờ", word: "Voi", emoji: "🐘", sentence: "Chú voi con vẫy tai chào các bạn.", deco: ["🌴", "💦", "🎪"] },
  { id: "x", upper: "X", lower: "x", sound: "xờ", word: "Xe đạp", emoji: "🚲", sentence: "Bé đạp xe đạp quanh công viên.", deco: ["🛞", "🌳", "☀️"] },
  { id: "y", upper: "Y", lower: "y", sound: "y", spokenSound: "i dài", word: "Y tá", spokenWord: "i tá", emoji: "👩‍⚕️", sentence: "Cô y tá chăm sóc bệnh nhân thật dịu dàng.", deco: ["🏥", "💗", "🩺"] },
];

const LETTERS = RAW_LETTERS.map((item, index) => ({
  ...item,
  kind: VOWELS.has(item.id) ? "vowel" : "consonant",
  kindLabel: VOWELS.has(item.id) ? "Nguyên âm" : "Phụ âm",
  pal: PALETTE[index % PALETTE.length],
}));

const PRAISES = ["Giỏi quá!", "Tuyệt vời!", "Bé làm đúng rồi!", "Xuất sắc quá!", "Chuẩn luôn!"];
const CONFETTI_COLORS = ["#ff6b6b", "#ff9f43", "#ffd93d", "#6bcb77", "#4d96ff", "#9b5de5", "#f15bb5", "#00bbf9"];
const CONFETTI_EMOJIS = ["⭐", "🎉", "✨", "🌈", "💖", "🌟"];

/* ------------------------------------------------------------- helpers --- */
function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { learned: {}, best: 0, soundOn: true };
    const data = JSON.parse(raw);
    const learned = {};
    if (data && data.learned && typeof data.learned === "object") {
      LETTERS.forEach((letter) => {
        if (data.learned[letter.id]) learned[letter.id] = true;
      });
    }
    return {
      learned,
      best: Number.isFinite(data?.best) ? Math.max(0, Math.min(QUESTIONS_PER_ROUND, data.best)) : 0,
      soundOn: data?.soundOn !== false,
    };
  } catch {
    return { learned: {}, best: 0, soundOn: true };
  }
}

function starsFor(firstTry, total) {
  if (total <= 0) return 0;
  const ratio = firstTry / total;
  if (ratio >= 0.9) return 3;
  if (ratio >= 0.65) return 2;
  if (ratio >= 0.4) return 1;
  return 0;
}

/* ---------------------------------------------------------------- audio --- */
let audioCtx = null;

function getAudioCtx() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  try {
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  } catch {
    return null;
  }
}

function playSequence(notes) {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  notes.forEach(({ freq, start = 0, dur = 0.15, type = "sine", gain = 0.07 }) => {
    try {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gainNode.gain.setValueAtTime(0.0001, now + start);
      gainNode.gain.exponentialRampToValueAtTime(gain, now + start + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.04);
    } catch {
      /* Sound effects are a bonus; ignore audio failures. */
    }
  });
}

const sfx = {
  tap: () => playSequence([{ freq: 660, dur: 0.08, type: "triangle", gain: 0.04 }]),
  pop: () => playSequence([{ freq: 520, dur: 0.07, type: "sine", gain: 0.05 }, { freq: 780, start: 0.06, dur: 0.1, type: "sine", gain: 0.05 }]),
  correct: () =>
    playSequence([
      { freq: 523.25, dur: 0.12, type: "triangle", gain: 0.07 },
      { freq: 659.25, start: 0.1, dur: 0.12, type: "triangle", gain: 0.07 },
      { freq: 783.99, start: 0.2, dur: 0.24, type: "triangle", gain: 0.07 },
    ]),
  wrong: () =>
    playSequence([
      { freq: 233, start: 0, dur: 0.16, type: "sawtooth", gain: 0.04 },
      { freq: 185, start: 0.14, dur: 0.2, type: "sawtooth", gain: 0.04 },
    ]),
  fanfare: () =>
    playSequence([
      { freq: 523.25, dur: 0.14, type: "triangle", gain: 0.08 },
      { freq: 659.25, start: 0.12, dur: 0.14, type: "triangle", gain: 0.08 },
      { freq: 783.99, start: 0.24, dur: 0.14, type: "triangle", gain: 0.08 },
      { freq: 1046.5, start: 0.37, dur: 0.36, type: "triangle", gain: 0.09 },
      { freq: 1318.5, start: 0.52, dur: 0.4, type: "sine", gain: 0.05 },
    ]),
};

const AUDIO_BASE = "/audio/vn";

function speechSound(letter) {
  return letter.spokenSound || letter.sound;
}

function speechWord(letter) {
  return letter.spokenWord || letter.word;
}

function soundClip(letter) {
  return { src: `${AUDIO_BASE}/letters/${letter.id}.mp3`, text: speechSound(letter) };
}

function wordClip(letter) {
  return { src: `${AUDIO_BASE}/words/${letter.id}.mp3`, text: speechWord(letter) };
}

function sentenceClip(letter) {
  return { src: `${AUDIO_BASE}/sentences/${letter.id}.mp3`, text: letter.sentence };
}

function pickVietnameseVoice() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices?.() || [];
  return (
    voices.find((voice) => (voice.lang || "").toLowerCase() === "vi-vn") ||
    voices.find((voice) => (voice.lang || "").toLowerCase().startsWith("vi")) ||
    null
  );
}

let speechTimer = null;
let speechRun = 0;
let speechAudio = null;

function stopVietnameseSpeech() {
  speechRun += 1;
  if (speechTimer) {
    clearTimeout(speechTimer);
    speechTimer = null;
  }
  if (speechAudio) {
    const audio = speechAudio;
    speechAudio = null;
    try {
      audio.onended = null;
      audio.onerror = null;
      audio.onloadedmetadata = null;
      audio.pause();
      audio.removeAttribute?.("src");
      audio.load?.();
    } catch {
      /* Ignore audio cleanup errors. */
    }
  }
  try {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    /* Speech is a bonus; ignore browsers without support. */
  }
}

function speakVietnamese(input, { rate = 0.8, pitch = 1.08, gap = 900 } = {}) {
  if (typeof window === "undefined") return;
  const parts = (Array.isArray(input) ? input : [input]).filter(Boolean);
  if (!parts.length) return;

  const synth = "speechSynthesis" in window ? window.speechSynthesis : null;
  const canPlayAudio = typeof Audio !== "undefined";
  if (!synth && !canPlayAudio) return;

  stopVietnameseSpeech();
  const run = speechRun;

  const finishPart = (index) => {
    if (run !== speechRun) return;
    if (speechTimer) {
      clearTimeout(speechTimer);
      speechTimer = null;
    }
    if (index + 1 >= parts.length) return;
    speechTimer = setTimeout(() => {
      speechTimer = null;
      speakPart(index + 1);
    }, gap);
  };

  const speakWithSynth = (text, onDone) => {
    if (!synth || !text) {
      onDone();
      return;
    }
    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "vi-VN";
      const voice = pickVietnameseVoice();
      if (voice) utterance.voice = voice;
      utterance.rate = rate;
      utterance.pitch = pitch;
      let done = false;
      const complete = () => {
        if (done) return;
        done = true;
        onDone();
      };
      utterance.onend = complete;
      utterance.onerror = complete;
      // Fallback when a browser does not fire onend reliably.
      speechTimer = setTimeout(complete, 1200 + text.length * 180);
      synth.speak(utterance);
    } catch {
      onDone();
    }
  };

  const speakPart = (index) => {
    if (run !== speechRun || index >= parts.length) return;
    const part = parts[index];
    const isAudioPart = part && typeof part === "object" && part.src;

    if (isAudioPart && canPlayAudio) {
      let handled = false;
      const clearTimer = () => {
        if (speechTimer) {
          clearTimeout(speechTimer);
          speechTimer = null;
        }
      };
      const fallback = () => {
        if (handled || run !== speechRun) return;
        handled = true;
        clearTimer();
        speechAudio = null;
        if (part.text && synth) speakWithSynth(part.text, () => finishPart(index));
        else finishPart(index);
      };
      const complete = () => {
        if (handled || run !== speechRun) return;
        handled = true;
        clearTimer();
        speechAudio = null;
        finishPart(index);
      };
      try {
        const audio = new Audio(part.src);
        speechAudio = audio;
        audio.preload = "auto";
        audio.onended = complete;
        audio.onerror = fallback;
        audio.onloadedmetadata = () => {
          if (handled || run !== speechRun) return;
          const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 6;
          if (speechTimer) clearTimeout(speechTimer);
          speechTimer = setTimeout(complete, duration * 1000 + 1500);
        };
        const playResult = audio.play();
        if (playResult && typeof playResult.catch === "function") {
          playResult.catch(fallback);
        }
      } catch {
        fallback();
      }
      return;
    }

    if (isAudioPart) {
      if (part.text && synth) speakWithSynth(part.text, () => finishPart(index));
      else finishPart(index);
      return;
    }

    if (typeof part === "string") {
      speakWithSynth(part, () => finishPart(index));
      return;
    }

    finishPart(index);
  };

  speakPart(0);
}

async function apiFetch(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
  return fetch(`${API}${path}`, { ...options, headers });
}

/* ------------------------------------------------------------- confetti --- */
function Confetti({ burst }) {
  const [pieces, setPieces] = useState([]);

  useEffect(() => {
    if (!burst) return undefined;
    const items = Array.from({ length: 52 }, (_, i) => {
      const isEmoji = Math.random() < 0.22;
      return {
        id: `${burst}-${i}`,
        left: Math.random() * 100,
        delay: Math.random() * 0.25,
        duration: 1.7 + Math.random() * 1.3,
        drift: Math.round((Math.random() - 0.5) * 220),
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        emoji: isEmoji ? pick(CONFETTI_EMOJIS) : "",
        size: 7 + Math.random() * 10,
        spin: Math.round(Math.random() * 720 - 360),
      };
    });
    setPieces(items);
    const timer = setTimeout(() => setPieces([]), 3400);
    return () => clearTimeout(timer);
  }, [burst]);

  if (!pieces.length) return null;
  return (
    <div className="vna-confetti" aria-hidden="true">
      {pieces.map((piece) => (
        <span
          key={piece.id}
          style={{
            left: `${piece.left}%`,
            animationDelay: `${piece.delay}s`,
            animationDuration: `${piece.duration}s`,
            "--drift": `${piece.drift}px`,
            "--spin": `${piece.spin}deg`,
            background: piece.emoji ? "transparent" : piece.color,
            fontSize: piece.emoji ? `${piece.size + 13}px` : undefined,
            width: piece.emoji ? "auto" : `${piece.size}px`,
            height: piece.emoji ? "auto" : `${piece.size * 1.35}px`,
          }}
        >
          {piece.emoji}
        </span>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------- flashcard --- */
function FlipCard({ card, flipped, onFlip, learned, onToggleLearned, soundOn, onSpeak, onBurst }) {
  const handleKey = (event) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onFlip();
    }
  };
  return (
    <div className="vna-card-stage">
      <div
        className={`vna-flip ${flipped ? "is-flipped" : ""}`}
        role="button"
        tabIndex={0}
        aria-label={`Thẻ chữ ${card.upper}. Nhấn để lật thẻ`}
        onClick={onFlip}
        onKeyDown={handleKey}
        style={{ "--c1": card.pal.c1, "--c2": card.pal.c2 }}
      >
        <div className="vna-flip-face vna-flip-front">
          <span className="vna-flip-chip">{card.kindLabel} · Âm “{card.sound}”</span>
          <div className="vna-flash-letter">
            <span>{card.upper}</span>
            <span>{card.lower}</span>
          </div>
          <div className="vna-flash-emoji" aria-hidden="true">
            {card.emoji}
          </div>
          <div className="vna-flash-word">{card.word}</div>
          <div className="vna-flash-actions" onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              className="vna-mini-btn"
              onClick={() => {
                if (soundOn) onSpeak([soundClip(card), wordClip(card)]);
              }}
            >
              🔊 Nghe
            </button>
            <button
              type="button"
              className={`vna-mini-btn ${learned ? "is-on" : ""}`}
              onClick={() => onToggleLearned(card.id)}
            >
              {learned ? "⭐ Đã học" : "☆ Đánh dấu"}
            </button>
          </div>
          <p className="vna-flip-hint">Chạm vào thẻ để lật xem câu ví dụ nhé!</p>
        </div>

        <div className="vna-flip-face vna-flip-back">
          <span className="vna-flip-chip">Câu ví dụ</span>
          <div className="vna-flash-emoji is-small" aria-hidden="true">
            {card.emoji}
          </div>
          <div className="vna-flash-word">{card.word}</div>
          <p className="vna-flash-sentence">“{card.sentence}”</p>
          <div className="vna-flash-actions" onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              className="vna-mini-btn"
              onClick={() => {
                if (soundOn) onSpeak(sentenceClip(card));
              }}
            >
              🔊 Đọc câu
            </button>
            <button
              type="button"
              className="vna-mini-btn"
              onClick={() => {
                if (soundOn) onSpeak(wordClip(card));
                if (onBurst) onBurst();
                if (onSpeak && soundOn) sfx.pop();
              }}
            >
              🗣️ Đọc to
            </button>
          </div>
          <p className="vna-flip-hint">Chạm lần nữa để quay lại mặt trước.</p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ trace pad --- */
function TracePad({ letter, onFinish, onSpeak, soundOn }) {
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const drawingRef = useRef(false);
  const lastRef = useRef(null);
  const hueRef = useRef(Math.floor(Math.random() * 360));
  const [hasInk, setHasInk] = useState(false);

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    drawingRef.current = false;
    lastRef.current = null;
    setHasInk(false);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return undefined;
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = wrap.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
    };
    resize();
    let observer;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(resize);
      observer.observe(wrap);
    }
    window.addEventListener("resize", resize);
    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, []);

  const pointFromEvent = (event) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top, width: rect.width };
  };

  const handlePointerDown = (event) => {
    event.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      /* Pointer capture is optional. */
    }
    const point = pointFromEvent(event);
    const ctx = canvas.getContext("2d");
    const lineWidth = Math.max(10, point.width * 0.045);
    hueRef.current = (hueRef.current + 24) % 360;
    ctx.fillStyle = `hsl(${hueRef.current} 92% 56%)`;
    ctx.beginPath();
    ctx.arc(point.x, point.y, lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    drawingRef.current = true;
    lastRef.current = point;
    setHasInk(true);
  };

  const handlePointerMove = (event) => {
    if (!drawingRef.current) return;
    event.preventDefault();
    const last = lastRef.current;
    if (!last) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const point = pointFromEvent(event);
    const ctx = canvas.getContext("2d");
    const lineWidth = Math.max(10, point.width * 0.045);
    hueRef.current = (hueRef.current + 3.5) % 360;
    ctx.strokeStyle = `hsl(${hueRef.current} 92% 56%)`;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
    lastRef.current = point;
  };

  const handlePointerUp = (event) => {
    drawingRef.current = false;
    lastRef.current = null;
    const canvas = canvasRef.current;
    if (canvas) {
      try {
        canvas.releasePointerCapture(event.pointerId);
      } catch {
        /* Ignore release errors. */
      }
    }
  };

  const handleFinish = () => {
    if (soundOn) {
      sfx.correct();
      onSpeak("Bé viết đẹp quá!");
    }
    onFinish(letter);
  };

  return (
    <div className="vna-trace-wrap" style={{ "--c1": letter.pal.c1, "--c2": letter.pal.c2 }}>
      <div className="vna-trace-head">
        <div className="vna-trace-info">
          <span className="vna-trace-badge">
            {letter.upper}
            {letter.lower}
          </span>
          <div>
            <strong>
              Tập viết chữ {letter.upper}
              {letter.lower}
            </strong>
            <p>
              Âm “{letter.sound}” · {letter.word} {letter.emoji}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="vna-btn vna-btn-ghost"
          onClick={() => {
            if (soundOn) {
              sfx.tap();
              onSpeak([soundClip(letter), wordClip(letter)]);
            }
          }}
        >
          🔊 Nghe mẫu
        </button>
      </div>

      <div className="vna-trace-board" ref={wrapRef}>
        <div className="vna-trace-lines" aria-hidden="true" />
        <div className="vna-trace-guide" aria-hidden="true">
          <span>{letter.upper}</span>
          <span>{letter.lower}</span>
        </div>
        <canvas
          ref={canvasRef}
          className="vna-trace-canvas"
          aria-label={`Bảng tập viết chữ ${letter.upper}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerUp}
        />
      </div>

      <p className="vna-trace-hint">Bé dùng ngón tay hoặc chuột đồ theo nét chữ mờ nhé! 🌈</p>

      <div className="vna-trace-actions">
        <button type="button" className="vna-btn vna-btn-ghost" onClick={clearCanvas}>
          🧽 Xóa bảng
        </button>
        <button type="button" className="vna-btn vna-btn-primary" onClick={handleFinish}>
          🎉 Bé viết xong rồi!
        </button>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- page --- */
export default function VnAlphaBet() {
  const [progress, setProgress] = useState(loadSaved);
  const { learned, best, soundOn } = progress;

  const [mode, setMode] = useState("explore");
  const [filter, setFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(null);
  const [popKey, setPopKey] = useState(0);
  const [burst, setBurst] = useState(0);
  const [toast, setToast] = useState(null);

  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const [traceIndex, setTraceIndex] = useState(0);

  const [quizPhase, setQuizPhase] = useState("idle");
  const [questions, setQuestions] = useState([]);
  const [qIndex, setQIndex] = useState(0);
  const [wrongPicks, setWrongPicks] = useState([]);
  const [solved, setSolved] = useState(false);
  const [firstTryCount, setFirstTryCount] = useState(0);
  const [stars, setStars] = useState(0);
  const [resultPoints, setResultPoints] = useState(null);

  const advanceTimer = useRef(null);
  const solvedRef = useRef(false);

  const learnedCount = useMemo(() => Object.keys(learned).length, [learned]);

  const speak = useCallback((text, options) => {
    if (!soundOn) return;
    speakVietnamese(text, options);
  }, [soundOn]);

  /* ------------------------------------------------------ global effects -- */
  useEffect(() => {
    document.title = "Bé học chữ cái tiếng Việt – JPNL";
    if ("speechSynthesis" in window) {
      window.speechSynthesis.getVoices?.();
    }
    return () => {
      document.title = "JPNL – Bé học tiếng Nhật N5";
      clearTimeout(advanceTimer.current);
      stopVietnameseSpeech();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      /* Storage may be unavailable in private mode. */
    }
  }, [progress]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!selectedId) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId]);

  /* -------------------------------------------------------- selected data -- */
  const selected = useMemo(
    () => LETTERS.find((letter) => letter.id === selectedId) || null,
    [selectedId]
  );

  const filteredLetters = useMemo(() => {
    if (filter === "vowel") return LETTERS.filter((letter) => letter.kind === "vowel");
    if (filter === "consonant") return LETTERS.filter((letter) => letter.kind === "consonant");
    return LETTERS;
  }, [filter]);

  const card = LETTERS[cardIndex];
  const traceLetter = LETTERS[traceIndex];
  const question = quizPhase === "playing" ? questions[qIndex] : null;

  /* ----------------------------------------------------------- auto speech -- */
  useEffect(() => {
    if (!selected || !soundOn) return undefined;
    const timer = setTimeout(() => speakVietnamese([soundClip(selected), wordClip(selected)]), 200);
    return () => clearTimeout(timer);
  }, [selectedId, soundOn]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (mode !== "cards" || !soundOn) return undefined;
    const timer = setTimeout(() => speakVietnamese([soundClip(card), wordClip(card)]), 320);
    return () => clearTimeout(timer);
  }, [mode, cardIndex, soundOn]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (mode !== "trace" || !soundOn) return undefined;
    const timer = setTimeout(() => speakVietnamese(`Tập viết chữ ${speechSound(traceLetter)}`), 320);
    return () => clearTimeout(timer);
  }, [mode, traceIndex, soundOn]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (mode !== "quiz" || quizPhase !== "playing" || !soundOn || !question) return undefined;
    if (question.type === "picture") return undefined;
    const timer = setTimeout(() => {
      if (question.type === "listen") speakVietnamese(wordClip(question.item));
      else if (question.type === "case") speakVietnamese(soundClip(question.item));
    }, 480);
    return () => clearTimeout(timer);
  }, [mode, quizPhase, qIndex, questions, soundOn]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ------------------------------------------------------------- handlers -- */
  const toggleSound = () => {
    const next = !progress.soundOn;
    if (!next) stopVietnameseSpeech();
    setProgress((prev) => ({ ...prev, soundOn: !prev.soundOn }));
    if (next) sfx.tap();
  };

  const openLetter = (id) => {
    setSelectedId(id);
    setPopKey((value) => value + 1);
    if (soundOn) sfx.tap();
  };

  const stepModalLetter = (delta) => {
    const currentIndex = LETTERS.findIndex((letter) => letter.id === selectedId);
    const next = LETTERS[(currentIndex + delta + LETTERS.length) % LETTERS.length];
    setSelectedId(next.id);
    setPopKey((value) => value + 1);
    if (soundOn) sfx.tap();
  };

  const learnLetter = useCallback(
    (id, { quiet = false } = {}) => {
      if (learned[id]) return;
      setProgress((prev) => {
        if (prev.learned[id]) return prev;
        return { ...prev, learned: { ...prev.learned, [id]: true } };
      });
      if (!quiet) {
        setBurst((value) => value + 1);
        if (soundOn) {
          sfx.correct();
          speakVietnamese("Giỏi quá! Bé đã học thêm một chữ mới.");
        }
        setToast({ tone: "good", text: "Đã thêm ⭐ vào bộ sưu tập chữ của bé!" });
      }
    },
    [learned, soundOn]
  );

  const toggleLearned = useCallback(
    (id) => {
      if (learned[id]) {
        setProgress((prev) => {
          const nextLearned = { ...prev.learned };
          delete nextLearned[id];
          return { ...prev, learned: nextLearned };
        });
        setToast({ tone: "info", text: "Đã bỏ đánh dấu chữ này." });
        return;
      }
      learnLetter(id);
    },
    [learned, learnLetter]
  );

  const goToCard = (nextIndex) => {
    const total = LETTERS.length;
    setCardIndex(((nextIndex % total) + total) % total);
    setFlipped(false);
    if (soundOn) sfx.tap();
  };

  const goToTrace = (nextIndex) => {
    const total = LETTERS.length;
    setTraceIndex(((nextIndex % total) + total) % total);
    if (soundOn) sfx.tap();
  };

  /* --------------------------------------------------------------- quiz ---- */
  const startQuiz = () => {
    clearTimeout(advanceTimer.current);
    const picked = shuffle(LETTERS).slice(0, QUESTIONS_PER_ROUND);
    const types = ["picture", "listen", "case"];
    const built = picked.map((item, index) => {
      const type = types[(index + Math.floor(Math.random() * 3)) % types.length];
      const answer = item.upper;
      const distractors = shuffle(LETTERS.filter((letter) => letter.upper !== answer))
        .slice(0, 3)
        .map((letter) => letter.upper);
      const options = shuffle([answer, ...distractors]);
      return { id: `${index}-${item.id}`, type, item, answer, options };
    });
    setQuestions(built);
    setQIndex(0);
    setWrongPicks([]);
    setSolved(false);
    solvedRef.current = false;
    setFirstTryCount(0);
    setStars(0);
    setResultPoints(null);
    setQuizPhase("playing");
    if (soundOn) sfx.pop();
  };

  const finishQuiz = useCallback(
    (finalFirstTry) => {
      clearTimeout(advanceTimer.current);
      const total = QUESTIONS_PER_ROUND;
      const earnedStars = starsFor(finalFirstTry, total);
      setQuizPhase("done");
      setStars(earnedStars);
      setResultPoints(null);
      setProgress((prev) => ({ ...prev, best: Math.max(prev.best, finalFirstTry) }));
      if (earnedStars > 0) setBurst((value) => value + 1);
      if (soundOn) {
        sfx.fanfare();
        const message = earnedStars >= 2 ? "Tuyệt vời! Bé giỏi quá!" : "Bé làm tốt lắm! Cùng cố gắng thêm nhé!";
        setTimeout(() => speakVietnamese(message), 550);
      }
      if (getToken()) {
        apiFetch("/score/game", {
          method: "POST",
          body: JSON.stringify({ mode: "listen", total, firstTry: finalFirstTry }),
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (data && data.status === "saved" && data.points_awarded > 0) {
              setResultPoints(data.points_awarded);
            }
          })
          .catch(() => {});
      }
    },
    [soundOn]
  );

  const answerQuestion = (option) => {
    if (!question || quizPhase !== "playing" || solvedRef.current) return;
    if (wrongPicks.includes(option)) return;

    if (option === question.answer) {
      solvedRef.current = true;
      setSolved(true);
      const isFirstTry = wrongPicks.length === 0;
      const nextFirstTry = firstTryCount + (isFirstTry ? 1 : 0);
      if (isFirstTry) setFirstTryCount(nextFirstTry);
      if (soundOn) {
        sfx.correct();
        speakVietnamese(pick(PRAISES));
      }
      setBurst((value) => value + 1);
      clearTimeout(advanceTimer.current);
      advanceTimer.current = setTimeout(() => {
        if (qIndex + 1 >= questions.length) {
          finishQuiz(nextFirstTry);
        } else {
          solvedRef.current = false;
          setQIndex((value) => value + 1);
          setWrongPicks([]);
          setSolved(false);
        }
      }, 1400);
      return;
    }

    setWrongPicks((prev) => [...prev, option]);
    if (soundOn) {
      sfx.wrong();
      speakVietnamese("Chưa đúng rồi, bé thử lại nhé!");
    }
  };

  const repeatQuestionAudio = () => {
    if (!question || !soundOn) return;
    sfx.tap();
    if (question.type === "case") speakVietnamese(soundClip(question.item));
    else speakVietnamese(wordClip(question.item));
  };

  /* -------------------------------------------------------------- render --- */
  const progressPercent = Math.round((learnedCount / LETTERS.length) * 100);
  const activeMode = MODES.find((entry) => entry.id === mode) || MODES[0];

  return (
    <div className="vna-app">
      <div className="vna-sky" aria-hidden="true">
        <span className="vna-sky-item" style={{ left: "4%", top: "10%", animationDelay: "0s" }}>☁️</span>
        <span className="vna-sky-item" style={{ left: "86%", top: "6%", animationDelay: "1.2s" }}>☁️</span>
        <span className="vna-sky-item" style={{ left: "72%", top: "34%", animationDelay: "0.6s" }}>🌟</span>
        <span className="vna-sky-item" style={{ left: "10%", top: "52%", animationDelay: "1.8s" }}>🎈</span>
        <span className="vna-sky-item" style={{ left: "92%", top: "62%", animationDelay: "2.2s" }}>🌈</span>
        <span className="vna-sky-item" style={{ left: "48%", top: "4%", animationDelay: "1s" }}>✨</span>
      </div>

      <header className="vna-hero">
        <div className="vna-hero-top">
          <a className="vna-back" href="/">
            ← Về trang chính
          </a>
          <button
            type="button"
            className={`vna-sound-toggle ${soundOn ? "is-on" : ""}`}
            aria-pressed={soundOn}
            onClick={toggleSound}
          >
            {soundOn ? "🔊 Âm thanh: Bật" : "🔇 Âm thanh: Tắt"}
          </button>
        </div>

        <div className="vna-hero-main">
          <div className="vna-mascot-wrap" aria-hidden="true">
            <div className="vna-mascot">🦉</div>
            <div className="vna-mascot-bubble">Cùng học chữ nhé!</div>
          </div>
          <div className="vna-hero-text">
            <p className="vna-eyebrow">Tiếng Việt vui nhộn</p>
            <h1>
              Bé Học Chữ Cái <span>Tiếng Việt</span>
            </h1>
            <p className="vna-sub">
              29 chữ cái với hình ảnh ngộ nghĩnh, âm thanh vui tai và trò chơi thú vị!
            </p>
          </div>
          <div className="vna-progress-card" aria-label={`Đã học ${learnedCount} trên ${LETTERS.length} chữ cái`}>
            <div className="vna-ring" style={{ "--p": progressPercent }}>
              <span>{progressPercent}%</span>
            </div>
            <div className="vna-progress-meta">
              <strong>
                {learnedCount}/{LETTERS.length}
              </strong>
              <span>chữ đã học</span>
              {best > 0 && <em>🏆 Kỷ lục: {best}/{QUESTIONS_PER_ROUND}</em>}
            </div>
          </div>
        </div>

        <nav className="vna-modes" aria-label="Chế độ học">
          {MODES.map((entry) => (
            <button
              key={entry.id}
              type="button"
              className={`vna-mode-btn ${mode === entry.id ? "is-active" : ""}`}
              style={{ "--mode-color": entry.color }}
              aria-pressed={mode === entry.id}
              onClick={() => {
                setMode(entry.id);
                if (soundOn) sfx.tap();
              }}
            >
              <span aria-hidden="true">{entry.emoji}</span>
              {entry.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="vna-main" data-mode={activeMode.id}>
        {/* ----------------------------------------------------- explore --- */}
        {mode === "explore" && (
          <section className="vna-explore" aria-label="Bảng chữ cái tiếng Việt">
            <div className="vna-filters">
              <button
                type="button"
                className={`vna-chip ${filter === "all" ? "is-active" : ""}`}
                onClick={() => setFilter("all")}
              >
                ✨ Tất cả ({LETTERS.length})
              </button>
              <button
                type="button"
                className={`vna-chip ${filter === "vowel" ? "is-active" : ""}`}
                onClick={() => setFilter("vowel")}
              >
                🎵 Nguyên âm ({LETTERS.filter((letter) => letter.kind === "vowel").length})
              </button>
              <button
                type="button"
                className={`vna-chip ${filter === "consonant" ? "is-active" : ""}`}
                onClick={() => setFilter("consonant")}
              >
                🔔 Phụ âm ({LETTERS.filter((letter) => letter.kind === "consonant").length})
              </button>
            </div>

            <div className="vna-grid">
              {filteredLetters.map((letter, index) => {
                const isLearned = !!learned[letter.id];
                return (
                  <button
                    key={letter.id}
                    type="button"
                    className={`vna-letter-card ${isLearned ? "is-learned" : ""}`}
                    style={{ "--c1": letter.pal.c1, "--c2": letter.pal.c2, "--i": index }}
                    aria-label={`Chữ ${letter.upper}, từ ${letter.word}`}
                    onClick={() => openLetter(letter.id)}
                  >
                    {isLearned && (
                      <span className="vna-card-star" aria-label="Đã học">
                        ⭐
                      </span>
                    )}
                    <span className="vna-card-letter">
                      <b>{letter.upper}</b>
                      <i>{letter.lower}</i>
                    </span>
                    <span className="vna-card-emoji" aria-hidden="true">
                      {letter.emoji}
                    </span>
                    <span className="vna-card-word">{letter.word}</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* ------------------------------------------------------- cards --- */}
        {mode === "cards" && (
          <section className="vna-cards" aria-label="Thẻ học chữ cái">
            <div className="vna-card-progress">
              <span style={{ width: `${((cardIndex + 1) / LETTERS.length) * 100}%` }} />
            </div>
            <div className="vna-card-meta">
              <span>
                Thẻ {cardIndex + 1}/{LETTERS.length}
              </span>
              <span>{card.kindLabel}</span>
            </div>

            <FlipCard
              card={card}
              flipped={flipped}
              onFlip={() => {
                setFlipped((value) => !value);
                if (soundOn) sfx.tap();
              }}
              learned={!!learned[card.id]}
              onToggleLearned={toggleLearned}
              soundOn={soundOn}
              onSpeak={speak}
              onBurst={() => setBurst((value) => value + 1)}
            />

            <div className="vna-card-controls">
              <button type="button" className="vna-btn vna-btn-ghost" onClick={() => goToCard(cardIndex - 1)}>
                ⬅ Thẻ trước
              </button>
              <button
                type="button"
                className="vna-btn vna-btn-primary"
                onClick={() => {
                  setFlipped((value) => !value);
                  if (soundOn) sfx.tap();
                }}
              >
                🔄 Lật thẻ
              </button>
              <button type="button" className="vna-btn vna-btn-ghost" onClick={() => goToCard(cardIndex + 1)}>
                Thẻ sau ➡
              </button>
            </div>
            <p className="vna-card-tip">
              Mẹo nhỏ: Bé hãy đọc to chữ cái và từ vừa học nhé! 📣
            </p>
          </section>
        )}

        {/* ------------------------------------------------------- trace --- */}
        {mode === "trace" && (
          <section className="vna-trace" aria-label="Tập viết chữ cái">
            <TracePad
              key={traceLetter.id}
              letter={traceLetter}
              soundOn={soundOn}
              onSpeak={speak}
              onFinish={(letter) => learnLetter(letter.id)}
            />
            <div className="vna-trace-nav">
              <button type="button" className="vna-btn vna-btn-ghost" onClick={() => goToTrace(traceIndex - 1)}>
                ⬅ Chữ trước
              </button>
              <span className="vna-trace-counter">
                {traceIndex + 1}/{LETTERS.length}
              </span>
              <button type="button" className="vna-btn vna-btn-ghost" onClick={() => goToTrace(traceIndex + 1)}>
                Chữ sau ➡
              </button>
            </div>
          </section>
        )}

        {/* -------------------------------------------------------- quiz --- */}
        {mode === "quiz" && (
          <section className="vna-quiz" aria-label="Trò chơi luyện tập chữ cái">
            {quizPhase === "idle" && (
              <div className="vna-quiz-card vna-quiz-intro">
                <div className="vna-quiz-mascot" aria-hidden="true">
                  🐣
                </div>
                <h2>Trò chơi chữ cái vui nhộn</h2>
                <p className="vna-quiz-desc">
                  Bé sẽ vừa nghe, vừa nhìn hình và chọn đúng chữ cái! Hoàn thành 10 câu để nhận sao thưởng nhé.
                </p>
                <div className="vna-quiz-points">
                  <div>
                    <span aria-hidden="true">🖼️</span>
                    <strong>Nhìn hình</strong>
                    <p>Đoán chữ cái đầu tiên của từ</p>
                  </div>
                  <div>
                    <span aria-hidden="true">👂</span>
                    <strong>Nghe từ</strong>
                    <p>Lắng nghe và chọn chữ đúng</p>
                  </div>
                  <div>
                    <span aria-hidden="true">🔤</span>
                    <strong>Ghép chữ</strong>
                    <p>Tìm chữ in hoa khớp với chữ thường</p>
                  </div>
                </div>
                {best > 0 && (
                  <p className="vna-quiz-best">
                    🏆 Kỷ lục của bé: <strong>{best}/{QUESTIONS_PER_ROUND}</strong> câu đúng ngay lần đầu
                  </p>
                )}
                <button type="button" className="vna-btn vna-btn-big vna-btn-primary" onClick={startQuiz}>
                  🚀 Bắt đầu chơi
                </button>
              </div>
            )}

            {quizPhase === "playing" && question && (
              <div className="vna-quiz-card">
                <div className="vna-quiz-top">
                  <span className="vna-quiz-counter">
                    Câu {qIndex + 1}/{questions.length}
                  </span>
                  <span className="vna-quiz-score">⭐ {firstTryCount} điểm</span>
                </div>
                <div className="vna-quiz-progress">
                  <span style={{ width: `${((qIndex + (solved ? 1 : 0)) / questions.length) * 100}%` }} />
                </div>
                <div className="vna-quiz-dots" aria-hidden="true">
                  {questions.map((entry, index) => (
                    <i
                      key={entry.id}
                      className={
                        index < qIndex || (index === qIndex && solved)
                          ? "is-done"
                          : index === qIndex
                            ? "is-current"
                            : ""
                      }
                    />
                  ))}
                </div>

                {question.type === "picture" && (
                  <>
                    <h2 className="vna-quiz-prompt">Hình này bắt đầu bằng chữ cái nào?</h2>
                    <div className="vna-quiz-stage">
                      <div className="vna-quiz-emoji" aria-hidden="true">
                        {question.item.emoji}
                      </div>
                      <div className="vna-quiz-word">
                        <span className="vna-blank">?</span>
                        <span>{question.item.word.slice(1)}</span>
                      </div>
                      <button type="button" className="vna-mini-btn" onClick={repeatQuestionAudio}>
                        🔊 Nghe từ
                      </button>
                    </div>
                  </>
                )}

                {question.type === "listen" && (
                  <>
                    <h2 className="vna-quiz-prompt">Nghe và chọn chữ cái đầu tiên của từ nhé!</h2>
                    <div className="vna-quiz-stage">
                      <button
                        type="button"
                        className="vna-listen-btn"
                        onClick={repeatQuestionAudio}
                        aria-label="Nghe lại từ"
                      >
                        <span aria-hidden="true">🔊</span>
                      </button>
                      <p className="vna-listen-hint">Bấm loa để nghe lại</p>
                    </div>
                  </>
                )}

                {question.type === "case" && (
                  <>
                    <h2 className="vna-quiz-prompt">Chữ in hoa nào khớp với chữ này?</h2>
                    <div className="vna-quiz-stage">
                      <div
                        className="vna-quiz-lower"
                        style={{ "--c1": question.item.pal.c1, "--c2": question.item.pal.c2 }}
                      >
                        {question.item.lower}
                      </div>
                      <button type="button" className="vna-mini-btn" onClick={repeatQuestionAudio}>
                        🔊 Nghe chữ
                      </button>
                    </div>
                  </>
                )}

                <div className="vna-quiz-options" role="group" aria-label="Các lựa chọn">
                  {question.options.map((option) => {
                    const isWrong = wrongPicks.includes(option);
                    const isCorrect = solved && option === question.answer;
                    return (
                      <button
                        key={`${question.id}-${option}`}
                        type="button"
                        className={`vna-quiz-option ${isWrong ? "is-wrong" : ""} ${isCorrect ? "is-correct" : ""}`}
                        disabled={(solved && !isCorrect) || isWrong}
                        onClick={() => answerQuestion(option)}
                      >
                        {option}
                        {isWrong && <span className="vna-option-mark">✗</span>}
                        {isCorrect && <span className="vna-option-mark">✓</span>}
                      </button>
                    );
                  })}
                </div>

                <div className="vna-quiz-feedback" aria-live="polite">
                  {solved && <span className="is-good">🎉 {question.answer} – {question.item.word}! Giỏi quá!</span>}
                  {!solved && wrongPicks.length > 0 && (
                    <span className="is-retry">😊 Chưa đúng rồi, bé thử chọn lại nhé!</span>
                  )}
                </div>
              </div>
            )}

            {quizPhase === "done" && (
              <div className="vna-quiz-card vna-result">
                <div className="vna-result-emoji" aria-hidden="true">
                  {stars >= 2 ? "🏆" : stars === 1 ? "🎖️" : "🌱"}
                </div>
                <div className="vna-result-stars" aria-label={`${stars} trên 3 sao`}>
                  {[0, 1, 2].map((index) => (
                    <span key={index} className={index < stars ? "is-on" : ""} style={{ animationDelay: `${index * 0.18}s` }}>
                      {index < stars ? "⭐" : "☆"}
                    </span>
                  ))}
                </div>
                <h2>{stars === 3 ? "Tuyệt vời! Bé đạt 3 sao!" : stars === 2 ? "Giỏi lắm! Bé đạt 2 sao!" : stars === 1 ? "Bé làm tốt lắm!" : "Cố gắng thêm chút nữa nhé!"}</h2>
                <p className="vna-result-score">
                  Bé đúng ngay lần đầu <strong>{firstTryCount}/{QUESTIONS_PER_ROUND}</strong> câu.
                </p>
                {resultPoints > 0 && (
                  <p className="vna-result-points">🌟 Bé được cộng +{resultPoints} điểm kinh nghiệm!</p>
                )}
                <div className="vna-result-actions">
                  <button type="button" className="vna-btn vna-btn-big vna-btn-primary" onClick={startQuiz}>
                    🔁 Chơi lại
                  </button>
                  <button
                    type="button"
                    className="vna-btn vna-btn-big vna-btn-ghost"
                    onClick={() => {
                      setMode("explore");
                      if (soundOn) sfx.tap();
                    }}
                  >
                    🔍 Khám phá chữ
                  </button>
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      {/* ---------------------------------------------------- detail modal --- */}
      {selected && (
        <div
          className="vna-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedId(null);
          }}
        >
          <section
            className="vna-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Học chữ ${selected.upper}`}
            style={{ "--c1": selected.pal.c1, "--c2": selected.pal.c2 }}
          >
            <button
              type="button"
              className="vna-modal-close"
              aria-label="Đóng"
              onClick={() => {
                setSelectedId(null);
                if (soundOn) sfx.tap();
              }}
            >
              ✕
            </button>

            <div className="vna-detail">
              <div className="vna-detail-left">
                <span className="vna-detail-chip">
                  {selected.kindLabel} · Âm “{selected.sound}”
                </span>
                <button
                  type="button"
                  className="vna-detail-pair"
                  key={`${selected.id}-${popKey}`}
                  aria-label={`Đọc chữ ${selected.upper}`}
                  onClick={() => {
                    setPopKey((value) => value + 1);
                    if (soundOn) {
                      sfx.tap();
                      speakVietnamese(soundClip(selected));
                    }
                  }}
                >
                  <span className="vna-detail-upper">{selected.upper}</span>
                  <span className="vna-detail-lower">{selected.lower}</span>
                </button>
                <div className="vna-detail-buttons">
                  <button
                    type="button"
                    className="vna-mini-btn is-strong"
                    onClick={() => {
                      if (soundOn) {
                        sfx.tap();
                        speakVietnamese(soundClip(selected));
                      }
                    }}
                  >
                    🔊 Nghe chữ
                  </button>
                  <button
                    type="button"
                    className="vna-mini-btn is-strong"
                    onClick={() => {
                      if (soundOn) {
                        sfx.tap();
                        speakVietnamese(wordClip(selected));
                      }
                    }}
                  >
                    🔊 Nghe từ
                  </button>
                </div>
                <button
                  type="button"
                  className={`vna-btn ${learned[selected.id] ? "vna-btn-starred" : "vna-btn-primary"}`}
                  onClick={() => toggleLearned(selected.id)}
                >
                  {learned[selected.id] ? "⭐ Bé đã học chữ này" : "☆ Đánh dấu đã học"}
                </button>
              </div>

              <div className="vna-detail-right">
                <div className="vna-scene">
                  {selected.deco.map((emoji, index) => (
                    <span
                      key={`${emoji}-${index}`}
                      className="vna-deco"
                      aria-hidden="true"
                      style={{
                        left: `${[9, 84, 13, 80][index % 4]}%`,
                        top: `${[12, 16, 78, 74][index % 4]}%`,
                        animationDelay: `${index * 0.45}s`,
                      }}
                    >
                      {emoji}
                    </span>
                  ))}
                  <button
                    type="button"
                    className="vna-scene-emoji-btn"
                    aria-label={`Nghe từ ${selected.word}`}
                    onClick={() => {
                      setPopKey((value) => value + 1);
                      if (soundOn) {
                        sfx.pop();
                        speakVietnamese(wordClip(selected));
                      }
                    }}
                  >
                    <span className="vna-scene-emoji" aria-hidden="true">
                      {selected.emoji}
                    </span>
                  </button>
                </div>
                <div className="vna-scene-word">
                  <span className="vna-scene-first">{selected.word.slice(0, 1)}</span>
                  <span>{selected.word.slice(1)}</span>
                </div>
                <p className="vna-scene-sentence">
                  <span aria-hidden="true">💬</span> {selected.sentence}
                </p>
              </div>
            </div>

            <div className="vna-modal-footer">
              <button type="button" className="vna-round-btn" aria-label="Chữ trước" onClick={() => stepModalLetter(-1)}>
                ←
              </button>
              <span className="vna-modal-counter">
                {LETTERS.findIndex((letter) => letter.id === selected.id) + 1}/{LETTERS.length}
              </span>
              <button type="button" className="vna-round-btn" aria-label="Chữ sau" onClick={() => stepModalLetter(1)}>
                →
              </button>
            </div>
          </section>
        </div>
      )}

      <Confetti burst={burst} />
      {toast && (
        <div className={`vna-toast is-${toast.tone}`} role="status">
          {toast.text}
        </div>
      )}
    </div>
  );
}
