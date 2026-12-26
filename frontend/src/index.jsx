import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import KanaKanji from "./KanaKanji.jsx";
import Sentences from "./Sentences.jsx";
import VnAlphaBet from "./VnAlphaBet.jsx";
import { StudyDayBar } from "./StudyDay.jsx";
import "./kana.css";
import "./kanaWriting.css";
import "./sentences.css";
import "./vnAlphaBet.css";
import "./studyDay.css";

const API = "/api";
const TOKEN_KEY = "jpnl_token";
const root = document.getElementById("root");
const originalFetch = window.fetch.bind(window);
let appStarted = false;

function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Continue without persistent storage if browser storage is unavailable.
  }
}

// The recovered app bundle uses plain fetch calls. Add the session token here
// so all of its protected API requests use the same authenticated session.
window.fetch = async (input, init = {}) => {
  const requestUrl = typeof input === "string" ? input : input.url;
  const url = new URL(requestUrl, window.location.href);
  const isApiRequest = url.pathname.startsWith("/api/");
  const isAuthRequest = url.pathname.startsWith("/api/auth/");
  const headers = new Headers(input instanceof Request ? input.headers : undefined);
  new Headers(init.headers || {}).forEach((value, key) => headers.set(key, value));
  const token = getToken();
  if (isApiRequest && !isAuthRequest && token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await originalFetch(input, { ...init, headers });
  if (isApiRequest && !isAuthRequest && response.status === 401 && getToken()) {
    setToken("");
    window.location.reload();
  }
  return response;
};

function addAuthStyles() {
  if (document.getElementById("jpnl-auth-styles")) return;
  const style = document.createElement("style");
  style.id = "jpnl-auth-styles";
  style.textContent = `
    .jpnl-auth-page{min-height:100vh;display:grid;place-items:center;padding:24px;background:radial-gradient(900px 420px at 90% 0%,#f4dedb,transparent 65%),#f6f3ee;color:#1f2430;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
    .jpnl-auth-card{width:min(440px,100%);padding:clamp(24px,6vw,42px);border:1px solid #e7e1d6;border-radius:20px;background:#fff;box-shadow:0 12px 32px #1f243017}
    .jpnl-auth-brand{display:flex;align-items:center;gap:14px;margin-bottom:26px}.jpnl-auth-mark{display:grid;place-items:center;width:52px;height:52px;border-radius:16px;background:#c8443b;color:white;font-size:30px;font-weight:800}
    .jpnl-auth-brand h1{margin:0;font-size:24px}.jpnl-auth-brand p{margin:2px 0 0;color:#6f7480;font-size:14px}
    .jpnl-auth-tabs{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:20px 0;padding:5px;border-radius:12px;background:#f6f3ee}.jpnl-auth-tabs button{border:0;border-radius:9px;padding:10px;background:transparent;color:#6f7480;font:inherit;font-weight:700;cursor:pointer}.jpnl-auth-tabs button.active{background:#fff;color:#c8443b;box-shadow:0 2px 8px #1f243012}
    .jpnl-auth-card h2{margin:0 0 6px;font-size:23px}.jpnl-auth-sub{margin:0 0 20px;color:#6f7480;font-size:14px;line-height:1.55}
    .jpnl-auth-field{display:block;margin:14px 0}.jpnl-auth-field span{display:block;margin-bottom:6px;font-size:14px;font-weight:700}.jpnl-auth-field input{width:100%;padding:12px 13px;border:1px solid #dcd7ce;border-radius:10px;background:#fff;color:#1f2430;font:inherit;outline:none}.jpnl-auth-field input:focus{border-color:#2f5d62;box-shadow:0 0 0 3px #2f5d621a}
    .jpnl-auth-error{margin:14px 0;padding:11px 13px;border-radius:10px;background:#fff0ef;color:#a5342d;font-size:14px;line-height:1.5}.jpnl-auth-submit{width:100%;margin-top:8px;padding:13px;border:0;border-radius:11px;background:#c8443b;color:#fff;font:inherit;font-weight:800;cursor:pointer}.jpnl-auth-submit:disabled{opacity:.65;cursor:wait}
    .jpnl-auth-footer{margin:18px 0 0;text-align:center;color:#6f7480;font-size:14px}.jpnl-auth-footer button{border:0;background:none;color:#a5342d;font:inherit;font-weight:700;text-decoration:underline;cursor:pointer}
    .jpnl-auth-loading{min-height:100vh;display:grid;place-items:center;color:#6f7480;font:16px system-ui,sans-serif}
    .jpnl-session-controls{position:fixed;top:12px;right:12px;z-index:10000;display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;max-width:calc(100vw - 24px);gap:10px;padding:8px 10px 8px 14px;border:1px solid #e7e1d6;border-radius:999px;background:#fff;box-shadow:0 4px 14px #1f24301c;color:#1f2430;font:13px system-ui,sans-serif}
    .jpnl-session-controls button{border:0;border-radius:999px;padding:7px 11px;background:#c8443b;color:#fff;font:inherit;font-weight:700;cursor:pointer}
    .jpnl-session-controls button:disabled{opacity:.65;cursor:wait}
    .jpnl-session-link{padding:7px 11px;border-radius:999px;background:#2f5d62;color:#fff;font-weight:700;text-decoration:none;white-space:nowrap}
    .jpnl-session-link:hover{background:#234549}
    @media(max-width:560px){.jpnl-session-controls{top:8px;right:8px;gap:5px;padding:6px 7px 6px 10px;font-size:12px}.jpnl-session-controls span{display:none}.jpnl-session-link{padding:6px 9px}.jpnl-session-controls button{padding:6px 9px}}
  `;
  document.head.appendChild(style);
}

function showAuth(mode = "login", message = "") {
  addAuthStyles();
  root.innerHTML = `
    <main class="jpnl-auth-page"><section class="jpnl-auth-card">
      <header class="jpnl-auth-brand"><span class="jpnl-auth-mark">日</span><div><h1>JPNL</h1><p>Học tiếng Nhật N5 vui cùng hình ảnh</p></div></header>
      <h2>${mode === "login" ? "Chào mừng bé trở lại! 🌸" : "Tạo tài khoản mới 🌸"}</h2>
      <p class="jpnl-auth-sub">Đăng nhập để lưu tiến độ học, điểm kinh nghiệm và huy hiệu của bé.</p>
      <div class="jpnl-auth-tabs"><button type="button" data-mode="login" class="${mode === "login" ? "active" : ""}">Đăng nhập</button><button type="button" data-mode="register" class="${mode === "register" ? "active" : ""}">Đăng ký</button></div>
      ${message ? `<div class="jpnl-auth-error" role="alert"></div>` : ""}
      <form id="jpnl-auth-form" novalidate>
        <label class="jpnl-auth-field"><span>Tên đăng nhập</span><input name="username" autocomplete="username" maxlength="30" required placeholder="Ví dụ: hana2015"></label>
        ${mode === "register" ? `<label class="jpnl-auth-field"><span>Tên hiển thị (không bắt buộc)</span><input name="display_name" autocomplete="nickname" maxlength="40" placeholder="Ví dụ: Bé Hana"></label>` : ""}
        <label class="jpnl-auth-field"><span>Mật khẩu</span><input name="password" type="password" autocomplete="${mode === "register" ? "new-password" : "current-password"}" minlength="6" maxlength="128" required placeholder="Ít nhất 6 ký tự"></label>
        ${mode === "register" ? `<label class="jpnl-auth-field"><span>Nhập lại mật khẩu</span><input name="confirm_password" type="password" autocomplete="new-password" minlength="6" maxlength="128" required placeholder="Nhập lại mật khẩu"></label>` : ""}
        <button class="jpnl-auth-submit" type="submit">${mode === "login" ? "Đăng nhập 🚀" : "Đăng ký & bắt đầu học 🎉"}</button>
      </form>
      <p class="jpnl-auth-footer">${mode === "login" ? `Chưa có tài khoản? <button type="button" data-switch="register">Đăng ký ngay</button>` : `Đã có tài khoản? <button type="button" data-switch="login">Đăng nhập</button>`}</p>
    </section></main>`;

  if (message) root.querySelector(".jpnl-auth-error").textContent = message;
  root.querySelectorAll("[data-mode], [data-switch]").forEach((button) => {
    button.addEventListener("click", () => showAuth(button.dataset.mode || button.dataset.switch));
  });
  root.querySelector("#jpnl-auth-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    const username = String(values.username || "").trim();
    const password = String(values.password || "");
    if (!username || !password) return showAuth(mode, "Bé nhập tên đăng nhập và mật khẩu nhé!");
    if (mode === "register" && !/^[A-Za-z0-9_.]{3,30}$/.test(username)) {
      return showAuth(mode, "Tên đăng nhập cần 3–30 ký tự, gồm chữ không dấu, số, dấu chấm hoặc gạch dưới.");
    }
    if (password.length < 6) return showAuth(mode, "Mật khẩu cần ít nhất 6 ký tự.");
    if (mode === "register" && password !== values.confirm_password) {
      return showAuth(mode, "Mật khẩu nhập lại chưa khớp. Bé kiểm tra lại nhé!");
    }

    const submit = form.querySelector("button[type=submit]");
    submit.disabled = true;
    submit.textContent = "Đang xử lý…";
    try {
      const path = mode === "register" ? "/auth/register" : "/auth/login";
      const payload = mode === "register"
        ? { username, password, confirm_password: values.confirm_password, display_name: String(values.display_name || "").trim() }
        : { username, password };
      const response = await originalFetch(`${API}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) return showAuth(mode, result.error || `Không thể đăng nhập (HTTP ${response.status}).`);
      if (!result.token) return showAuth(mode, "Máy chủ chưa trả về token đăng nhập.");
      setToken(result.token);
      await startApp(result.user);
    } catch (error) {
      showAuth(mode, `Không kết nối được máy chủ: ${error.message}`);
    }
  });
}

function hideSessionControls() {
  document.getElementById("jpnl-session-controls")?.remove();
}

function showSessionControls(user) {
  addAuthStyles();
  hideSessionControls();
  const controls = document.createElement("div");
  controls.id = "jpnl-session-controls";
  controls.className = "jpnl-session-controls";
  const name = user?.display_name || user?.username || "Tài khoản";
  const sentenceLink = document.createElement("a");
  sentenceLink.className = "jpnl-session-link";
  sentenceLink.href = "/sentences";
  sentenceLink.textContent = "🧩 Cấu trúc câu";
  const kanaLink = document.createElement("a");
  kanaLink.className = "jpnl-session-link";
  kanaLink.href = "/kana";
  kanaLink.textContent = "🔤 Kana & Kanji";
  const vnLink = document.createElement("a");
  vnLink.className = "jpnl-session-link";
  vnLink.href = "/vn-alpha-bet";
  vnLink.textContent = "🇻🇳 Chữ cái tiếng Việt";
  const label = document.createElement("span");
  label.textContent = `Xin chào, ${name}`;
  const logout = document.createElement("button");
  logout.type = "button";
  logout.textContent = "Đăng xuất";
  logout.addEventListener("click", async () => {
    logout.disabled = true;
    logout.textContent = "Đang thoát…";
    const token = getToken();
    try {
      if (token) {
        await originalFetch(`${API}/auth/logout`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    } catch {
      // Always clear local credentials, even when the server is unreachable.
    } finally {
      setToken("");
      hideSessionControls();
      window.location.reload();
    }
  });
  controls.append(sentenceLink, kanaLink, vnLink, label, logout);
  document.body.appendChild(controls);
}

let studyHeaderRoot = null;

// The learner page itself is rendered into #root by the recovered app bundle,
// so the study-day header gets its own React root right above it (top of page).
function mountStudyHeader() {
  if (studyHeaderRoot) return;
  let host = document.getElementById("jpnl-study-header");
  if (!host) {
    host = document.createElement("div");
    host.id = "jpnl-study-header";
    document.body.insertBefore(host, root);
  }
  studyHeaderRoot = createRoot(host);
  studyHeaderRoot.render(<StudyDayBar reserveControls />);
}

async function startApp(user) {
  if (appStarted) return;
  appStarted = true;
  showSessionControls(user);
  mountStudyHeader();
  root.innerHTML = `<div class="jpnl-auth-loading">Đang tải lộ trình học…</div>`;
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "/recovery/index.css";
  const cssReady = new Promise((resolve) => {
    css.addEventListener("load", resolve, { once: true });
    css.addEventListener("error", resolve, { once: true });
  });
  document.head.appendChild(css);
  await cssReady;
  const script = document.createElement("script");
  script.type = "module";
  script.src = "/recovery/index.js";
  script.addEventListener("error", () => {
    appStarted = false;
    hideSessionControls();
    showAuth("login", "Không tải được ứng dụng. Hãy tải lại trang hoặc kiểm tra máy chủ.");
  }, { once: true });
  document.body.appendChild(script);
}

async function initialize() {
  root.innerHTML = `<div class="jpnl-auth-loading">Đang kiểm tra phiên đăng nhập…</div>`;
  const token = getToken();
  if (token) {
    try {
      const response = await originalFetch(`${API}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const result = await response.json().catch(() => ({}));
        return startApp(result.user);
      }
    } catch {
      // Show the sign-in form if the auth service cannot be reached.
    }
    setToken("");
  }
  showAuth("login");
}

const currentPath = window.location.pathname.replace(/\/+$/, "") || "/";
if (currentPath === "/vn-alpha-bet" || currentPath.startsWith("/vn-alpha-bet/")) {
  createRoot(root).render(
    <StrictMode>
      <StudyDayBar />
      <VnAlphaBet />
    </StrictMode>
  );
} else if (currentPath === "/kana" || currentPath.startsWith("/kana/")) {
  createRoot(root).render(
    <StrictMode>
      <StudyDayBar />
      <KanaKanji />
    </StrictMode>
  );
} else if (
  currentPath === "/sentences" ||
  currentPath.startsWith("/sentences/") ||
  currentPath === "/grammar" ||
  currentPath.startsWith("/grammar/")
) {
  createRoot(root).render(
    <StrictMode>
      <StudyDayBar />
      <Sentences />
    </StrictMode>
  );
} else {
  initialize();
}
