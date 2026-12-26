import { useEffect, useRef, useState } from "react";

const API = "/api";
const UPDATE_EVENT = "jpnl:study-update";
const HEARTBEAT_EVERY_SECONDS = 15;
const MAX_PENDING_SECONDS = 300;
const IDLE_LIMIT_MS = 5 * 60 * 1000;
const ACTIVITY_EVENTS = [
  "pointerdown",
  "mousedown",
  "mousemove",
  "keydown",
  "scroll",
  "touchstart",
  "wheel",
];

function hasToken() {
  try {
    return Boolean(localStorage.getItem("jpnl_token"));
  } catch (err) {
    return false;
  }
}

function formatDate(iso) {
  const parts = String(iso || "").slice(0, 10).split("-");
  if (parts.length !== 3) return "";
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

/**
 * Counts active time spent in the app (tab visible + learner recently active)
 * and flushes it to the backend in small heartbeats. The backend adds those
 * seconds to today's total and answers with a fresh study-day summary.
 */
function useStudyTracker(enabled) {
  useEffect(() => {
    if (!enabled) return undefined;

    let pending = 0;
    let inFlight = false;
    let lastTick = Date.now();
    let lastActivity = Date.now();

    const markActivity = () => {
      lastActivity = Date.now();
    };

    async function flush(keepalive = false) {
      if (inFlight) return;
      const whole = Math.floor(pending);
      if (whole < 1) return;
      pending -= whole;
      inFlight = true;
      try {
        const res = await fetch(`${API}/study/heartbeat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ seconds: whole }),
          keepalive,
        });
        if (!res.ok) {
          // 401 is handled by the auth wrapper (reload / logout); drop the time
          // instead of retrying forever. Other errors are retried next tick.
          if (res.status !== 401) {
            pending = Math.min(MAX_PENDING_SECONDS, pending + whole);
          }
          return;
        }
        const summary = await res.json();
        window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail: summary }));
        lastTick = Date.now();
      } catch (err) {
        pending = Math.min(MAX_PENDING_SECONDS, pending + whole);
      } finally {
        inFlight = false;
      }
    }

    const timer = window.setInterval(() => {
      const now = Date.now();
      const delta = (now - lastTick) / 1000;
      lastTick = now;
      const active =
        document.visibilityState === "visible" &&
        now - lastActivity <= IDLE_LIMIT_MS;
      // Ignore huge gaps (screen locked / computer slept): only count the
      // regular 1-second ticks while the learner is really present.
      if (active && delta > 0 && delta <= 10) {
        pending = Math.min(MAX_PENDING_SECONDS, pending + delta);
      }
      if (pending >= HEARTBEAT_EVERY_SECONDS) flush();
    }, 1000);

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        flush(true);
      } else {
        lastTick = Date.now();
        lastActivity = Date.now();
      }
    };
    const onPageHide = () => {
      flush(true);
    };

    ACTIVITY_EVENTS.forEach((name) =>
      window.addEventListener(name, markActivity, { passive: true })
    );
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);

    return () => {
      window.clearInterval(timer);
      ACTIVITY_EVENTS.forEach((name) =>
        window.removeEventListener(name, markActivity)
      );
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      flush(true);
    };
  }, [enabled]);
}

/**
 * Top-of-page learner header:
 *  - total qualifying study days since joining,
 *  - current consecutive-day streak (a skipped day resets it to 0),
 *  - today's 20-minute progress,
 *  - this week's Monday–Sunday study checklist.
 */
export function StudyDayBar({ reserveControls = false }) {
  const [tokenPresent] = useState(hasToken);
  const [summary, setSummary] = useState(null);
  const [failed, setFailed] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const celebrateTimer = useRef(null);

  useStudyTracker(tokenPresent);

  useEffect(() => {
    if (!tokenPresent) return undefined;
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch(`${API}/study/summary`);
        if (!res.ok) {
          if (!cancelled) setFailed(true);
          return;
        }
        const json = await res.json();
        if (!cancelled) {
          setSummary(json);
          setFailed(false);
        }
      } catch (err) {
        if (!cancelled && !summary) setFailed(true);
      }
    }

    load();
    const timer = window.setInterval(load, 60000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokenPresent]);

  useEffect(() => {
    function onUpdate(event) {
      const next = event.detail;
      if (!next) return;
      setSummary(next);
      setFailed(false);
      if (next.became_qualified) {
        setCelebrate(true);
        if (celebrateTimer.current) clearTimeout(celebrateTimer.current);
        celebrateTimer.current = setTimeout(() => setCelebrate(false), 5000);
      }
    }
    window.addEventListener(UPDATE_EVENT, onUpdate);
    return () => window.removeEventListener(UPDATE_EVENT, onUpdate);
  }, []);

  useEffect(
    () => () => {
      if (celebrateTimer.current) clearTimeout(celebrateTimer.current);
    },
    []
  );

  if (!tokenPresent) return null;

  const wrapClass = `study-topbar-wrap${reserveControls ? " reserve-controls" : ""}`;

  if (!summary) {
    if (failed) return null;
    return (
      <div className={wrapClass}>
        <section className="study-topbar study-topbar-loading" aria-busy="true">
          <span>⏳ Đang tải tiến độ học…</span>
        </section>
      </div>
    );
  }

  const requiredMinutes = summary.required_minutes || 20;
  const requiredSeconds = summary.required_seconds || requiredMinutes * 60;
  const progressPct = Math.max(
    0,
    Math.min(100, Math.round((summary.seconds_today / requiredSeconds) * 100))
  );
  const remainingMinutes = Math.max(
    0,
    Math.ceil((summary.remaining_seconds || 0) / 60)
  );
  const week = summary.week || { days: [], qualified_count: 0 };
  const joinedLabel = formatDate(summary.joined_at);

  return (
    <div className={wrapClass}>
      <section className="study-topbar" aria-label="Tiến độ học theo ngày">
        <div className="study-topbar-main">
          <div className="study-metric" title="Số ngày bé đã học đủ 20 phút">
            <span className="study-metric-icon" aria-hidden="true">
              📅
            </span>
            <div className="study-metric-text">
              <strong>{summary.total_days}</strong>
              <span>Tổng ngày học</span>
            </div>
          </div>

          <div className="study-metric streak" title="Số ngày học liên tiếp không nghỉ">
            <span className="study-metric-icon" aria-hidden="true">
              🔥
            </span>
            <div className="study-metric-text">
              <strong>{summary.current_streak}</strong>
              <span>Ngày liên tục</span>
            </div>
          </div>

          <div className="study-today">
            <div className="study-today-row">
              <span className="study-today-label">⏱️ Hôm nay</span>
              <strong>
                {summary.minutes_today}/{requiredMinutes} phút
              </strong>
            </div>
            <div
              className="study-today-bar"
              role="progressbar"
              aria-label="Tiến độ học hôm nay"
              aria-valuemin={0}
              aria-valuemax={requiredMinutes}
              aria-valuenow={Math.min(requiredMinutes, summary.minutes_today)}
            >
              <span
                className={`study-today-fill${summary.qualified_today ? " done" : ""}`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <p
              className={`study-today-note${celebrate ? " celebrate" : ""}${
                summary.qualified_today ? " done" : ""
              }`}
              role="status"
              aria-live="polite"
            >
              {celebrate
                ? "🎉 Tuyệt vời! Hôm nay đã đủ 20 phút — tính +1 ngày học!"
                : summary.qualified_today
                  ? "✓ Hôm nay đã tính là 1 ngày học"
                  : `Học thêm ${remainingMinutes} phút nữa để tính ngày học hôm nay`}
            </p>
          </div>
        </div>

        <div className="study-week-block">
          <div className="study-week-head">
            <span className="study-week-title">🗓️ Checklist học trong tuần</span>
            <span className="study-week-count">
              {week.qualified_count}/7 ngày
            </span>
          </div>
          <ol className="study-week-list">
            {week.days.map((day) => {
              const classes = [
                "study-week-day",
                day.qualified ? "done" : "",
                day.is_today ? "today" : "",
                day.is_future ? "future" : "",
              ]
                .filter(Boolean)
                .join(" ");
              const label = `${day.weekday} ${day.date}: ${day.minutes} phút${
                day.qualified ? " — đã tính ngày học" : ""
              }${day.is_today ? " (hôm nay)" : ""}`;
              return (
                <li
                  key={day.date}
                  className={classes}
                  title={label}
                  aria-label={label}
                >
                  <span className="study-week-dow">{day.weekday}</span>
                  <span className="study-week-dot">
                    {day.qualified ? "✓" : day.day_number}
                  </span>
                  <span className="study-week-min">
                    {day.minutes > 0 ? `${day.minutes}p` : "—"}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="study-week-meta">
            {joinedLabel
              ? `Thành viên từ ${joinedLabel} · ${summary.days_since_join} ngày tham gia lớp`
              : "Mỗi ngày học đủ 20 phút được tính +1 ngày"}
            {summary.longest_streak > 0
              ? ` · Kỷ lục ${summary.longest_streak} ngày liên tục`
              : ""}
          </p>
        </div>
      </section>
    </div>
  );
}
