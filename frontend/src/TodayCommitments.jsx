import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ListChecks,
  RefreshCw
} from "lucide-react";

import api from "./api";
import { formatCalendarDay } from "./dateTime";

function getErrorMessage(error) {
  return error?.response?.data?.detail ||
    error?.message ||
    "An unexpected error occurred.";
}

function getStatusDetails(status) {
  const statuses = {
    scheduled: ["Planned", "blue"],
    in_progress: ["In focus", "orange"],
    paused: ["Paused", "orange"],
    completed: ["Completed", "green"],
    missed: ["Missed", "red"]
  };
  const [label, color] = statuses[status] || ["Unknown", "gray"];
  return { label, color };
}

function formatTime(value, timezone) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Time unavailable";
  return date.toLocaleTimeString([], {
    timeZone: timezone,
    hour: "numeric",
    minute: "2-digit"
  });
}

export default function TodayCommitments({ user }) {
  const timezone = localStorage.getItem("commitly_timezone") ||
    user.timezone ||
    Intl.DateTimeFormat().resolvedOptions().timeZone ||
    "UTC";
  const [today, setToday] = useState(() => formatCalendarDay(new Date(), timezone));
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let activeDay = formatCalendarDay(new Date(), timezone);
    const interval = window.setInterval(() => {
      const currentDay = formatCalendarDay(new Date(), timezone);
      if (currentDay === activeDay) return;
      activeDay = currentDay;
      setToday(currentDay);
    }, 10_000);
    return () => window.clearInterval(interval);
  }, [timezone]);

  useEffect(() => {
    let active = true;

    async function refresh(showLoading) {
      if (showLoading) {
        setLoading(true);
        setTasks([]);
      }
      try {
        const result = await api.get("/commitments", {
          params: { day: today }
        });
        if (!Array.isArray(result.data)) {
          throw new Error("The commitments response was invalid.");
        }
        if (!active) return;
        setTasks([...result.data].sort(
          (first, second) => new Date(first.start_at) - new Date(second.start_at)
        ));
        setError("");
      } catch (requestError) {
        if (active) {
          setTasks([]);
          setError(getErrorMessage(requestError));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    refresh(true);
    const interval = window.setInterval(() => refresh(false), 30_000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [today, refreshKey]);

  const completed = tasks.filter((task) => task.status === "completed").length;
  const focused = tasks.filter((task) => ["in_progress", "paused"].includes(task.status)).length;
  const todayLabel = new Date().toLocaleDateString([], {
    timeZone: timezone,
    weekday: "long",
    month: "long",
    day: "numeric"
  });

  return (
    <section className="student-desk-today" aria-labelledby="student-desk-today-title">
      <div className="student-desk-today-header">
        <div className="student-desk-today-icon"><CalendarDays size={20} /></div>
        <div>
          <span className="eyebrow">YOUR LOCAL DAY · {todayLabel}</span>
          <h2 id="student-desk-today-title">Today’s commitments</h2>
          <p>Only the plan for today appears here. Use Commitments to create or update tasks.</p>
        </div>
        <Link className="secondary small student-desk-today-link" to="/commitments">
          Open today’s plan <ArrowRight size={15} />
        </Link>
      </div>

      <div className="student-desk-today-stats">
        <span><ListChecks size={15} /><b>{tasks.length}</b> planned</span>
        <span><CheckCircle2 size={15} /><b>{completed}</b> complete</span>
        <span><Clock3 size={15} /><b>{focused}</b> in focus</span>
      </div>

      {loading ? (
        <div className="empty student-desk-today-message">Loading today’s commitments…</div>
      ) : error ? (
        <div className="notice student-desk-today-error" role="alert">
          <span>Today’s commitments could not be loaded: {error}</span>
          <button
            type="button"
            className="secondary small"
            onClick={() => setRefreshKey((key) => key + 1)}
          >
            <RefreshCw size={14} /> Try again
          </button>
        </div>
      ) : tasks.length ? (
        <div className="student-desk-today-list">
          {tasks.map((task) => {
            const { label, color } = getStatusDetails(task.status);
            return (
              <article className={`student-desk-today-task ${task.status}`} key={task.id}>
                <div className="student-desk-today-time">
                  <strong>{formatTime(task.start_at, timezone)}</strong>
                  <span>{formatTime(task.end_at, timezone)}</span>
                </div>
                <div className="student-desk-today-task-copy">
                  <div className="student-desk-today-task-heading">
                    <h3>{task.title}</h3>
                    <span className={`status ${color}`}>{label}</span>
                  </div>
                  <span className="student-desk-today-category">
                    {task.category || "Personal"}
                  </span>
                  {task.description && <p>{task.description}</p>}
                </div>
                {(task.status === "in_progress" || task.status === "paused") && (
                  <Link className="secondary small" to={`/focus/${task.id}`}>
                    Return to focus
                  </Link>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-card student-desk-today-empty">
          <div className="empty-icon"><CalendarDays size={22} /></div>
          <h3>No commitments planned for today</h3>
          <p>Your Study Desk won’t show future tasks. Add something to today’s plan when it’s open.</p>
          <Link className="primary small" to="/commitments">Open today’s commitments</Link>
        </div>
      )}
    </section>
  );
}
