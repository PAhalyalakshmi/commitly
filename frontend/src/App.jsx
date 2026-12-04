
import React, {
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";

import {
  Routes,
  Route,
  NavLink,
  useNavigate,
  useSearchParams,
  useParams,
  useLocation
} from "react-router-dom";

import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import api from "./api";
import {
  requestNativeAlarmPermissions,
  scheduleNativeMorningAlarm
} from "./nativeAlarms";
import {
  addCalendarDays,
  formatCalendarDay,
  formatDateTimeInput,
  parseDateTimeInput
} from "./dateTime";
import { getDailyStudySpark } from "./dailyStudySparks";
import StudentDesk from "./StudentDesk";
import {
  MAX_ALARM_SNOOZES,
  nextAlarmSnoozeState
} from "./alarmSnooze";
import { getStudySkillProgress } from "./studySkills";
import LearnLab from "./LearnLab";
import ConversationPractice from "./ConversationPractice";

import {
  Home,
  CalendarDays,
  ChartNoAxesColumn,
  History,
  UserRound,
  Settings,
  Brain,
  MessageCircle,
  LogOut,
  Plus,
  AlarmClock,
  CheckCircle2,
  Clock,
  Camera,
  Video,
  Pause,
  Play,
  Eye,
  Menu,
  X,
  Moon,
  Sun,
  Sparkles,
  NotebookPen
} from "lucide-react";

const AVATAR_CHOICES = [
  ["⭐", "Star"],
  ["🦋", "Butterfly"],
  ["🐻", "Bear"],
  ["🐱", "Cat"],
  ["🐼", "Panda"],
  ["🦄", "Unicorn"],
  ["🐸", "Frog"],
  ["🌈", "Rainbow"],
  ["🚀", "Rocket"],
  ["🐶", "Puppy"],
  ["🌻", "Sunflower"],
  ["🐬", "Dolphin"],
  ["🐨", "Koala"],
  ["🦊", "Fox"],
  ["🐧", "Penguin"]
];

const TASK_CATEGORIES = [
  "Mathematics",
  "Science",
  "Reading",
  "Language",
  "Homework",
  "Revision",
  "Creative",
  "Break",
  "Chores",
  "Personal"
];

const CATEGORY_EMOJIS = {
  Mathematics: "➗",
  Science: "🔬",
  Reading: "📚",
  Language: "🔤",
  Homework: "✏️",
  Revision: "🧠",
  Creative: "🎨",
  Break: "🌿",
  Chores: "🧹",
  Personal: "✨"
};

const STUDY_SKILLS = [
  ["Mathematics", "➗"],
  ["Science", "🔬"],
  ["Reading", "📚"],
  ["Language", "🔤"],
  ["Homework", "✏️"],
  ["Revision", "🧠"],
  ["Creative", "🎨"]
];

const TASK_TEMPLATES = [
  ["✏️", "Homework sprint", "Homework", 30, "Choose one assignment and finish the next small part."],
  ["➗", "Math practice", "Mathematics", 25, "Try a few problems, then check your work."],
  ["📚", "Read a chapter", "Reading", 20, "Read one chapter or a few pages without distractions."],
  ["🧠", "Revise a lesson", "Revision", 25, "Review your notes and write down three key ideas."],
  ["🔬", "Science discovery", "Science", 25, "Review one concept, then explain it in your own words."],
  ["🧹", "Organize your study space", "Personal", 10, "Get your books and desk ready for today's tasks."],
  ["🃏", "Flashcard review", "Revision", 15, "Test yourself with active recall, then revisit the cards you missed."],
  ["📝", "Past-paper practice", "Mathematics", 30, "Try exam questions and note the topics you want to review."],
  ["✍️", "Essay outline", "Homework", 25, "Draft a thesis, outline your main points, and list useful evidence."],
  ["🔤", "Vocabulary practice", "Language", 15, "Review new words and use a few of them in your own sentences."],
  ["🧪", "Lab notes review", "Science", 20, "Review one experiment and write down what its results taught you."],
  ["🌿", "Screen-free reset", "Break", 5, "Stretch, drink some water, and give your eyes a short rest."]
];

function AvatarBadge({ user, size = "" }) {
  const [imageUrl, setImageUrl] = useState("");

  useEffect(() => {
    let active = true;
    let objectUrl;
    setImageUrl("");

    if (!user?.avatar_file) return undefined;

    api.get("/me/avatar", { responseType: "blob" })
      .then((result) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(result.data);
        setImageUrl(objectUrl);
      })
      .catch(() => {
        if (active) setImageUrl("");
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [user?.avatar_file]);

  const fallback = user?.avatar_emoji ||
    user?.name?.[0]?.toUpperCase() ||
    "⭐";

  return (
    <div className={`avatar ${size}`} role="img" aria-label={`${user?.name || "Your"} profile picture`}>
      {imageUrl ? (
        <img src={imageUrl} alt={`${user?.name || "Your"} profile`} />
      ) : (
        <span>{fallback}</span>
      )}
    </div>
  );
}

function activeTimezone() {
  return localStorage.getItem("commitly_timezone") ||
    Intl.DateTimeFormat().resolvedOptions().timeZone ||
    "UTC";
}

function localDay(date = new Date()) {
  return formatCalendarDay(date, activeTimezone());
}

function dateInput(date) {
  return formatDateTimeInput(date, activeTimezone());
}

function endOfLocalDay(day = localDay()) {
  const end = parseDateTimeInput(`${day}T23:59`, activeTimezone());
  return new Date(end.getTime() + 59999).toISOString();
}

function countdownLabel(targetTime, now) {
  const remaining = Math.max(0, Math.floor((targetTime - now) / 1000));
  const hours = String(Math.floor(remaining / 3600)).padStart(2, "0");
  const minutes = String(Math.floor(remaining % 3600 / 60)).padStart(2, "0");
  const seconds = String(remaining % 60).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

function getAlarmSnoozeState(alarmId) {
  const saved = JSON.parse(
    localStorage.getItem(`commitly_alarm_snooze_${alarmId}`) || "{}"
  );
  return {
    count: Number.isInteger(saved.count) && saved.count >= 0 ? saved.count : 0,
    until: Number.isFinite(saved.until) && saved.until >= 0 ? saved.until : 0
  };
}

function fmt(date) {
  return new Date(date).toLocaleTimeString([], {
    timeZone: activeTimezone(),
    hour: "2-digit",
    minute: "2-digit"
  });
}

function formatDayLabel(day, options) {
  return parseDateTimeInput(`${day}T12:00`, activeTimezone())
    .toLocaleDateString([], { ...options, timeZone: activeTimezone() });
}

function errorMessage(error) {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => item?.msg)
      .filter((message) => typeof message === "string");
    if (messages.length) return messages.join("; ");
  }
  if (typeof error?.response?.data?.message === "string") {
    return error.response.data.message;
  }
  return error?.message || "Something went wrong";
}

function playAlarmTone() {
  try {
    const context = new (
      window.AudioContext ||
      window.webkitAudioContext
    )();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.frequency.value = 880;
    gain.gain.value = 0.08;
    oscillator.start();
    oscillator.stop(context.currentTime + 0.7);
    setTimeout(() => context.close(), 1000);
  } catch {
    // Browser audio may require a prior user gesture.
  }
}

function AppearanceToggle({ theme, setTheme, className = "" }) {
  const nextTheme = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      className={`theme-toggle ${className}`.trim()}
      aria-label={`Switch to ${nextTheme} mode`}
      title={`Switch to ${nextTheme} mode`}
      onClick={() => setTheme(nextTheme)}
    >
      {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
      <span>{theme === "dark" ? "Dark" : "Light"}</span>
    </button>
  );
}

/* ================= AUTH ================= */

function Auth({ mode, onAuth, theme, setTheme }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [duplicateEmail, setDuplicateEmail] = useState(false);

  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();

    setBusy(true);
    setNote("");
    setDuplicateEmail(false);

    try {
      if (mode === "forgot") {
        const result = await api.post(
          "/auth/forgot-password",
          { email }
        );

        let message = result.data.message;

        if (result.data.dev_reset_link) {
          message += " " + result.data.dev_reset_link;
        }

        setNote(message);
        return;
      }

      const endpoint =
        mode === "register"
          ? "/auth/register"
          : "/auth/login";

      const body =
        mode === "register"
          ? { name, email, password }
          : { email, password };

      const result = await api.post(endpoint, body);

      localStorage.setItem(
        "commitly_token",
        result.data.access_token
      );

      onAuth(result.data.user);

      navigate("/");
    } catch (error) {
      if (mode === "register" && error?.response?.status === 409) {
        setDuplicateEmail(true);
        setNote("An account with this email already exists. Log in or reset your password.");
      } else {
        setNote(errorMessage(error));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-shell">
      <AppearanceToggle
        theme={theme}
        setTheme={setTheme}
        className="auth-theme-toggle"
      />
      <div className="auth-brand">
        <div className="logo-mark">C</div>
        <h1>Commitly</h1>
        <p>Turn study goals into quests. Focus, earn XP, and celebrate progress.</p>
      </div>

      <div className="auth-feature-pills" aria-label="Student planner features">
        <span>🗺️ Study quests</span>
        <span>⏱️ Focus sessions</span>
        <span>🧠 Daily brain sparks</span>
        <span>⭐ XP &amp; streaks</span>
      </div>

      <form className="auth-card" onSubmit={submit}>
        <h2>
          {mode === "register"
            ? "Create your account"
            : mode === "forgot"
            ? "Reset password"
            : "Welcome back"}
        </h2>

        <p className="muted">
          {mode === "register"
            ? "Start building your daily consistency."
            : mode === "forgot"
            ? "We'll email you a secure reset link."
            : "Continue your commitments."}
        </p>

        {mode === "register" && (
          <label>
            Full name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength="2"
              placeholder="Your name"
            />
          </label>
        )}

        <label>
          Email address
          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setDuplicateEmail(false);
              setNote("");
            }}
            required
            placeholder="you@example.com"
          />
        </label>

        {mode !== "forgot" && (
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength="8"
              placeholder="At least 8 characters"
            />
          </label>
        )}

        {note && (
          <div className="notice" role="alert">
            {note}
            {duplicateEmail && (
              <div className="auth-duplicate-actions">
                <button type="button" onClick={() => navigate("/login")}>
                  Log in
                </button>
                <button type="button" onClick={() => navigate("/forgot-password")}>
                  Reset password
                </button>
              </div>
            )}
          </div>
        )}

        <button className="primary wide" disabled={busy}>
          {busy
            ? "Please wait..."
            : mode === "register"
            ? "Create account"
            : mode === "forgot"
            ? "Send reset link"
            : "Login"}
        </button>

        <div className="auth-links">
          {mode === "login" ? (
            <>
              <button
                type="button"
                onClick={() => navigate("/forgot-password")}
              >
                Forgot password?
              </button>

              <span>·</span>

              <button
                type="button"
                onClick={() => navigate("/register")}
              >
                Create account
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => navigate("/login")}
            >
              Back to login
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

/* ================= RESET PASSWORD ================= */

function ResetPassword({ theme, setTheme }) {
  const [params] = useSearchParams();

  const [password, setPassword] = useState("");
  const [note, setNote] = useState("");

  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();

    try {
      const result = await api.post(
        "/auth/reset-password",
        {
          token: params.get("token"),
          password
        }
      );

      setNote(result.data.message);

      setTimeout(() => {
        navigate("/login");
      }, 1500);
    } catch (error) {
      setNote(errorMessage(error));
    }
  }

  return (
    <div className="auth-shell">
      <AppearanceToggle
        theme={theme}
        setTheme={setTheme}
        className="auth-theme-toggle"
      />
      <form className="auth-card" onSubmit={submit}>
        <h2>Create new password</h2>

        <label>
          New password
          <input
            type="password"
            minLength="8"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>

        {note && <div className="notice">{note}</div>}

        <button className="primary wide">
          Save password
        </button>
      </form>
    </div>
  );
}

/* ================= USER LAYOUT ================= */

function Layout({ user, setUser, theme, setTheme, children }) {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const focusMode = location.pathname.startsWith("/focus/");
  const navigate = useNavigate();

  const links = [
    ["/", Home, "Home"],
    ["/commitments", CalendarDays, "Commitments"],
    ["/desk", NotebookPen, "Study Desk"],
    ["/learn", Brain, "Learn Lab"],
    ["/conversation", MessageCircle, "Lingo Quest"],
    ["/progress", ChartNoAxesColumn, "Progress"],
    ["/history", History, "History"],
    ["/profile", UserRound, "Profile"],
    ["/settings", Settings, "Settings"]
  ];

  function logout() {
    localStorage.removeItem("commitly_token");

    setUser(null);

    navigate("/login");
  }

  return (
    <div className={`app-layout ${focusMode ? "focus-layout" : ""}`}>
      {!focusMode && <aside className={`sidebar ${open ? "show" : ""}`}>
        <div className="brand">
          <div className="logo-mark">C</div>

          <span>Commitly</span>

          <button
            className="mobile-close"
            onClick={() => setOpen(false)}
          >
            <X />
          </button>
        </div>

        <div className="nav-label">WORKSPACE</div>

        {links.map(([to, Icon, label]) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `nav-item ${isActive ? "active" : ""}`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}

        <div className="sidebar-bottom">
          <div className="user-mini">
            <AvatarBadge user={user} />

            <div>
              <b>{user?.name}</b>
              <small>{user?.email}</small>
            </div>
          </div>

          <button className="nav-item logout" onClick={logout}>
            <LogOut size={18} />
            Log out
          </button>
        </div>
      </aside>}

      {!focusMode && open && (
        <div
          className="overlay"
          onClick={() => setOpen(false)}
        />
      )}

      <main className="main">
        {!focusMode && <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setOpen(true)}
          >
            <Menu />
          </button>

          <span className="muted">
            Your daily commitment space
          </span>

          <AppearanceToggle theme={theme} setTheme={setTheme} />

          <div className="top-user">
            <span>{user?.name}</span>

            <AvatarBadge user={user} />
          </div>
        </header>}

        <div className="page">
          <GlobalAlarms />
          {children}
        </div>
      </main>
    </div>
  );
}

/* ================= USER FETCH ================= */

function useUser() {
  const [user, setUserState] = useState(null);
  const [loading, setLoading] = useState(true);

  function setUser(nextUser) {
    setUserState(nextUser);
    if (nextUser?.timezone) {
      localStorage.setItem("commitly_timezone", nextUser.timezone);
    } else {
      localStorage.removeItem("commitly_timezone");
    }
  }

  useEffect(() => {
    if (localStorage.getItem("commitly_token")) {
      api.get("/me")
        .then((result) => {
          setUser(result.data);
        })
        .catch(() => {
          localStorage.removeItem("commitly_token");
          localStorage.removeItem("commitly_timezone");
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      localStorage.removeItem("commitly_timezone");
      setLoading(false);
    }
  }, []);

  return {
    user,
    setUser,
    loading
  };
}

/* ================= NOTIFICATIONS ================= */

function AlarmPermission() {
  const [allowed, setAllowed] = useState(
    "Notification" in window &&
    Notification.permission === "granted"
  );

  async function requestPermission() {
    if ("Notification" in window) {
      const permission =
        await Notification.requestPermission();

      setAllowed(permission === "granted");
    }
    if (window.AudioContext || window.webkitAudioContext) {
      const context = new (
        window.AudioContext ||
        window.webkitAudioContext
      )();
      await context.resume();
      await context.close();
    }
  }

  return (
    <div className="notice-row">
      <AlarmClock size={18} />

      <span>
        {allowed
          ? "Browser notifications enabled"
          : "Enable browser notifications for task alarms"}
      </span>

      {!allowed && (
        <button
          className="subtle"
          onClick={requestPermission}
        >
          Enable
        </button>
      )}
    </div>
  );
}

/* ================= TASK ALARM ================= */

function useAlarms(tasks, settings) {
  const [activeAlarm, setActiveAlarm] = useState(null);

  useEffect(() => {
    if (!activeAlarm) return undefined;
    playAlarmTone();
    const interval = setInterval(playAlarmTone, 5000);
    return () => clearInterval(interval);
  }, [activeAlarm]);

  useEffect(() => {
    if (!settings?.task_alarms && !settings?.morning_alarm) return;

    function checkAlarms() {
      if (activeAlarm) return;
      const now = Date.now();
      const currentDay = localDay();

      if (
        !Capacitor.isNativePlatform() &&
        settings?.morning_alarm &&
        settings.morning_alarm_time
      ) {
        const morningAt = parseDateTimeInput(
          `${currentDay}T${settings.morning_alarm_time}`,
          activeTimezone()
        );
        const morningDismissedKey = `commitly_alarm_dismissed_morning_${currentDay}`;
        const morningSnooze = getAlarmSnoozeState(`morning_${currentDay}`);

        if (
          now >= morningAt.getTime() &&
          now <= morningAt.getTime() + 60 * 60 * 1000 &&
          !localStorage.getItem(morningDismissedKey) &&
          now >= morningSnooze.until &&
          activeAlarm?.id !== `morning_${currentDay}`
        ) {
          if (
            settings?.notifications !== false &&
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            new Notification("Good morning — start your day", {
              body: "Open Commitly and begin today's plan."
            });
          }
          setActiveAlarm({
            id: `morning_${currentDay}`,
            type: "morning",
            title: "Start your day",
            start_at: morningAt.toISOString(),
            snoozeCount: morningSnooze.count
          });
          return;
        }
      }

      if (settings?.task_alarms) {
        for (const task of tasks) {
          const start = new Date(task.start_at).getTime();
          const end = new Date(task.day_end_at || task.end_at).getTime();

          if (
            task.status !== "scheduled" ||
            now > end
          ) continue;

          const reminderKey = `commitly_reminded_${task.id}`;
          if (
            now < start &&
            now >= start - 5 * 60 * 1000 &&
            !localStorage.getItem(reminderKey)
          ) {
            localStorage.setItem(reminderKey, "1");
            if (
              settings?.notifications !== false &&
              "Notification" in window &&
              Notification.permission === "granted"
            ) {
              new Notification("Quest starts in 5 minutes", {
                body: `Get ready for: ${task.title}`
              });
            }
          }

          if (now < start) continue;

          const alarmKey = `commitly_alarm_dismissed_${task.id}`;
          const snooze = getAlarmSnoozeState(task.id);

          if (
            localStorage.getItem(alarmKey) ||
            now < snooze.until
          ) continue;

          if (
            settings?.notifications !== false &&
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            new Notification("Commitly task time", {
              body: `Start your task: ${task.title}`
            });
          }

          setActiveAlarm({
            ...task,
            snoozeCount: snooze.count
          });
          break;
        }
      }
    }

    checkAlarms();
    const interval = setInterval(checkAlarms, 1000);

    return () => clearInterval(interval);
  }, [tasks, settings, activeAlarm]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform() || !settings?.morning_alarm) return undefined;

    let listener;
    LocalNotifications.addListener("localNotificationReceived", (notification) => {
      if (notification.extra?.type !== "morning") return;
      const day = localDay();
      setActiveAlarm((current) => current || {
        id: `morning_${day}`,
        type: "morning",
        title: "Start your day",
        start_at: new Date().toISOString(),
        snoozeCount: getAlarmSnoozeState(`morning_${day}`).count
      });
    }).then((registeredListener) => {
      listener = registeredListener;
    });

    return () => {
      listener?.remove();
    };
  }, [settings?.morning_alarm]);

  function snoozeAlarm() {
    if (!activeAlarm) return;

    const storedSnooze = getAlarmSnoozeState(activeAlarm.id);
    const nextSnooze = nextAlarmSnoozeState(
      storedSnooze.count,
      activeAlarm.snoozeCount,
      Date.now()
    );
    if (!nextSnooze) return;

    localStorage.setItem(
      `commitly_alarm_snooze_${activeAlarm.id}`,
      JSON.stringify(nextSnooze)
    );
    setActiveAlarm(null);
  }

  function dismissAlarm() {
    if (!activeAlarm) return;
    localStorage.setItem(
      `commitly_alarm_dismissed_${activeAlarm.id}`,
      "1"
    );
    setActiveAlarm(null);
  }

  return { activeAlarm, snoozeAlarm, dismissAlarm };
}

function GlobalAlarms() {
  const [tasks, setTasks] = useState([]);
  const [settings, setSettings] = useState({});
  const [error, setError] = useState("");
  const [nativeAlarmError, setNativeAlarmError] = useState("");
  const nativeScheduleSignature = useRef("");
  const { activeAlarm, snoozeAlarm, dismissAlarm } =
    useAlarms(tasks, settings);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;

    async function refreshAlarms() {
      try {
        const day = localDay();
        const [taskResult, settingsResult] = await Promise.all([
          api.get("/commitments", { params: { day } }),
          api.get("/settings")
        ]);
        const closeResult = await api.post("/commitments/close-day", null, {
          params: { day }
        });
        const latestTasks = closeResult.data.marked_missed
          ? await api.get("/commitments", { params: { day } })
          : taskResult;
        if (mounted) {
          setTasks(latestTasks.data);
          setSettings(settingsResult.data);
          setError("");

          if (Capacitor.isNativePlatform()) {
            const alarmSettings = settingsResult.data;
            const signature = [
              alarmSettings.morning_alarm,
              alarmSettings.morning_alarm_time
            ].join(":");
            if (signature !== nativeScheduleSignature.current) {
              nativeScheduleSignature.current = signature;
              scheduleNativeMorningAlarm(alarmSettings)
                .then((result) => {
                  if (mounted) {
                    setNativeAlarmError(
                      result.reason === "notifications"
                        ? "Enable notifications to receive the alarm while Commitly is closed."
                        : result.reason === "exact-alarm"
                          ? "Allow exact alarms in Android settings for an on-time morning alarm."
                          : ""
                    );
                  }
                })
                .catch((scheduleError) => {
                  if (mounted) setNativeAlarmError(errorMessage(scheduleError));
                });
            }
          }
        }
      } catch (loadError) {
        if (mounted) setError(`Alarms could not be refreshed: ${errorMessage(loadError)}`);
      }
    }

    refreshAlarms();
    const interval = setInterval(refreshAlarms, 10000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;

    let listener;
    LocalNotifications.addListener(
      "localNotificationActionPerformed",
      async ({ notification }) => {
        if (notification.extra?.type !== "morning") return;
        try {
          await api.post("/settings/morning-alarm/acknowledge");
          navigate("/commitments");
        } catch (actionError) {
          setError(`The alarm opened, but couldn't unlock today's plan: ${errorMessage(actionError)}`);
        }
      }
    ).then((registeredListener) => {
      listener = registeredListener;
    });

    return () => {
      listener?.remove();
    };
  }, [navigate]);

  async function acknowledgeAndOpenPlan() {
    try {
      await api.post("/settings/morning-alarm/acknowledge");
      dismissAlarm();
      navigate("/commitments");
    } catch (actionError) {
      setError(`Today's plan couldn't be unlocked: ${errorMessage(actionError)}`);
    }
  }

  return (
    <>
      {error && <div className="notice">{error}</div>}
      {nativeAlarmError && <div className="notice">{nativeAlarmError}</div>}
      {activeAlarm && (
        <div className="alarm-banner" role="alertdialog" aria-live="assertive">
          <div className="alarm-banner-icon"><AlarmClock size={23} /></div>
          <div className="alarm-banner-copy">
            <strong>{activeAlarm.type === "morning" ? "Good morning — start your day" : `It’s time for ${activeAlarm.title}`}</strong>
            <span>
              {activeAlarm.type === "morning" ? "Your morning alarm" : `Scheduled for ${fmt(activeAlarm.start_at)}`} ·
              {" "}{activeAlarm.snoozeCount >= MAX_ALARM_SNOOZES
                ? "No snoozes left"
                : "One snooze available"}
            </span>
          </div>
          <div className="alarm-banner-actions">
            {activeAlarm.snoozeCount < MAX_ALARM_SNOOZES && (
              <button className="secondary small" onClick={snoozeAlarm}>
                Snooze once · 5 min
              </button>
            )}
            <button
              className="primary small"
              onClick={async () => {
                if (activeAlarm.type === "morning") {
                  await acknowledgeAndOpenPlan();
                  return;
                }
                try {
                  await api.post(
                    `/commitments/${activeAlarm.id}/action`,
                    { action: "start" }
                  );
                  dismissAlarm();
                  navigate(`/focus/${activeAlarm.id}`);
                } catch (actionError) {
                  alert(errorMessage(actionError));
                }
              }}
            >
              <Play size={15} /> {activeAlarm.type === "morning" ? "Open today's plan" : "Start task"}
            </button>
            <button className="subtle" onClick={dismissAlarm}>Dismiss</button>
          </div>
        </div>
      )}
    </>
  );
}

/* ================= DASHBOARD ================= */

function Dashboard({ user }) {
  const [tasks, setTasks] = useState([]);
  const [progress, setProgress] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  async function refresh() {
    try {
      const day = localDay();

      const taskResult = await api.get("/commitments", {
        params: { day }
      });

      setTasks(taskResult.data);
      setError("");

      api.get("/progress")
        .then((result) => setProgress(result.data))
        .catch((progressError) => setError(errorMessage(progressError)));

    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    let activeDay = localDay();
    const interval = setInterval(() => {
      const currentDay = localDay();
      if (currentDay === activeDay) return;
      activeDay = currentDay;
      refresh();
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const completed = tasks.filter(
    (task) => task.status === "completed"
  ).length;

  const rate = tasks.length
    ? Math.round(completed / tasks.length * 100)
    : 0;

  return (
    <>
      <div className="welcome">
        <div>
          <div className="eyebrow">
            {new Date().toLocaleDateString([], {
              timeZone: activeTimezone(),
              weekday: "long",
              month: "long",
              day: "numeric"
            })}
          </div>

          <h1>
            Good{" "}
            {Number(new Intl.DateTimeFormat("en-US", {
              timeZone: activeTimezone(),
              hour: "2-digit",
              hourCycle: "h23"
            }).format(new Date())) < 12
              ? "morning"
              : Number(new Intl.DateTimeFormat("en-US", {
                timeZone: activeTimezone(),
                hour: "2-digit",
                hourCycle: "h23"
              }).format(new Date())) < 17
              ? "afternoon"
              : "evening"}
            , {user?.name?.split(" ")[0]} 👋
          </h1>

          <p className="muted">
            Make today count. Keep the promises you make to yourself.
          </p>
        </div>

        <button
          className="primary"
          onClick={() => navigate("/commitments")}
        >
          <Plus size={18} />
          Add commitment
        </button>
      </div>

      <AlarmPermission />

      <div className="stats-grid">
        <Stat
          title="Today's tasks"
          value={tasks.length}
          icon={CalendarDays}
        />

        <Stat
          title="Completed"
          value={completed}
          icon={CheckCircle2}
        />

        <Stat
          title="Missed"
          value={tasks.filter(
            (task) => task.status === "missed"
          ).length}
          icon={Clock}
        />

        <Stat
          title="Completion"
          value={`${rate}%`}
          icon={ChartNoAxesColumn}
        />
      </div>

      {progress && <RewardBoard progress={progress} tasks={tasks} />}
      <DailyStudySpark key={user.id} user={user} navigate={navigate} />
      <NextQuest tasks={tasks} navigate={navigate} />

      <div className="section-heading">
        <div>
          <h2>Today's timeline</h2>

          <p className="muted">
            Your commitments, in scheduled order
          </p>
        </div>

        <a href="/commitments" className="text-link">
          View all →
        </a>
      </div>

      {error && <div className="notice">{error}</div>}

      {loading ? (
        <div className="empty">
          Loading your commitments...
        </div>
      ) : tasks.length === 0 ? (
        <div className="empty-card">
          <div className="empty-icon">
            <CalendarDays />
          </div>

          <h3>Your day is open</h3>

          <p>
            Plan a commitment to turn your intention into action.
          </p>

          <a className="primary" href="/commitments">
            <Plus size={18} />
            Create first task
          </a>
        </div>
      ) : (
        <div className="task-list">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              refresh={refresh}
            />
          ))}
        </div>
      )}
    </>
  );
}

/* ================= STAT CARD ================= */

function Stat({ title, value, icon: Icon }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{title}</span>
        <Icon size={18} />
      </div>

      <strong>{value}</strong>
    </div>
  );
}

function dateOffset(day, offset) {
  return addCalendarDays(day, offset);
}

function getStreak(days) {
  const completedDays = new Set(
    Object.entries(days || {})
      .filter(([, value]) => value.completed > 0)
      .map(([day]) => day)
  );
  const today = localDay();
  let cursor = completedDays.has(today) ? today : dateOffset(today, -1);
  let streak = 0;

  while (completedDays.has(cursor)) {
    streak += 1;
    cursor = dateOffset(cursor, -1);
  }

  return streak;
}

function RewardBoard({ progress, tasks }) {
  const streak = getStreak(progress.days);
  const xp = progress.completed * 50;
  const level = Math.floor(xp / 250) + 1;
  const levelProgress = xp % 250;
  const todayCompleted = tasks.filter(
    (task) => task.status === "completed"
  ).length;
  const planComplete = tasks.length > 0 &&
    todayCompleted === tasks.length;
  const badges = [
    ["🌟", "First star", "Complete your first quest", progress.completed >= 1],
    ["🧭", "Quest explorer", "Complete 5 quests", progress.completed >= 5],
    ["🏅", "Quest champion", "Complete 25 quests", progress.completed >= 25],
    ["🔥", "3-day streak", "Show up 3 days in a row", streak >= 3],
    ["👑", "Week hero", "Show up 7 days in a row", streak >= 7]
  ];

  return (
    <section className="reward-board" aria-label="Your rewards and daily challenge">
      <div className="reward-heading">
        <div>
          <div className="eyebrow">YOUR QUEST BOARD</div>
          <h2>Every little step earns a star ✨</h2>
        </div>
        <div className="streak-pill" title="Days in a row with at least one completed task">
          🔥 {streak} day{streak === 1 ? "" : "s"}
        </div>
      </div>

      <div className="reward-columns">
        <div className="xp-card">
          <div className="xp-topline">
            <span className="xp-mascot" aria-hidden="true">⭐</span>
            <div>
              <span className="tiny muted">LEVEL {level}</span>
              <strong>{xp} XP</strong>
            </div>
          </div>
          <div className="xp-progress" role="progressbar" aria-label="Progress to next level" aria-valuenow={levelProgress} aria-valuemin="0" aria-valuemax="250">
            <span style={{ width: `${levelProgress / 250 * 100}%` }} />
          </div>
          <small>{250 - levelProgress} XP to level {level + 1} · earn 50 XP for each finished quest</small>
        </div>

        <div className={`daily-challenge ${planComplete ? "complete" : ""}`}>
          <div className="challenge-icon" aria-hidden="true">{planComplete ? "🎉" : "🎯"}</div>
          <div className="challenge-copy">
            <strong>{planComplete ? "Today's challenge complete!" : "Today's little challenge"}</strong>
            <span>
              {tasks.length
                ? `${todayCompleted} of ${tasks.length} quests finished`
                : "Add a quest to get your day started"}
            </span>
          </div>
          {tasks.length > 0 && (
            <div className="challenge-progress" aria-label={`${todayCompleted} of ${tasks.length} tasks complete`}>
              {todayCompleted}/{tasks.length}
            </div>
          )}
        </div>
      </div>

      <div className="badge-row" aria-label="Achievements">
        {badges.map(([icon, title, description, earned]) => (
          <div className={`achievement ${earned ? "earned" : "locked"}`} key={title} title={description}>
            <span aria-hidden="true">{earned ? icon : "🔒"}</span>
            <small>{title}</small>
          </div>
        ))}
      </div>
    </section>
  );
}

function DailyStudySpark({ user, navigate }) {
  const today = localDay();
  const spark = getDailyStudySpark(today);
  const storageKey = `commitly_daily_study_spark_${user.id}`;
  const [completedDay, setCompletedDay] = useState(
    () => localStorage.getItem(storageKey) || ""
  );
  const completed = completedDay === today;

  function markComplete() {
    if (completed) return;
    localStorage.setItem(storageKey, today);
    setCompletedDay(today);
  }

  return (
    <section className={`daily-study-spark ${completed ? "complete" : ""}`} aria-labelledby="daily-study-spark-title">
      <div className="daily-study-spark-heading">
        <span className="daily-study-spark-icon" aria-hidden="true">{spark.icon}</span>
        <div>
          <span className="eyebrow">STUDENT FIELD GUIDE · {spark.category}</span>
          <h2 id="daily-study-spark-title">Today&apos;s Study Spark: {spark.title}</h2>
          <p>{spark.insight}</p>
        </div>
      </div>
      <div className="daily-study-spark-action">
        <div>
          <strong>Try it today</strong>
          <p>{spark.action}</p>
        </div>
        <div className="daily-study-spark-buttons">
          <button
            type="button"
            className="primary small"
            onClick={markComplete}
            disabled={completed}
          >
            {completed ? "Spark saved for today" : "I tried this today"}
          </button>
          <button
            type="button"
            className="secondary small"
            onClick={() => navigate(spark.route)}
          >
            {spark.routeLabel} <Sparkles size={14} />
          </button>
        </div>
        <small role="status">
          {completed
            ? "Nice work showing up for your learning today."
            : "One small action is enough to make today count."}
        </small>
      </div>
    </section>
  );
}

function NextQuest({ tasks, navigate }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);

  const active = tasks.find((task) =>
    task.status === "in_progress" || task.status === "paused"
  );
  const upcoming = tasks
    .filter((task) => task.status === "scheduled")
    .sort((a, b) => new Date(a.start_at) - new Date(b.start_at))[0];
  const quest = active || upcoming;
  const allDone = tasks.length > 0 &&
    tasks.every((task) => task.status === "completed");
  let headline = "A fresh quest is waiting";
  let detail = "Add a small task and give yourself a chance to win.";
  let actionLabel = "Plan a quest";
  let urgent = false;

  if (active?.status === "in_progress") {
    headline = "Your quest is underway!";
    detail = "You’re doing great—jump back into your focus session.";
    actionLabel = "Continue focus";
  } else if (active?.status === "paused") {
    headline = "Your quest is paused";
    detail = "Ready when you are. Pick up right where you left off.";
    actionLabel = "Resume quest";
  } else if (upcoming) {
    const milliseconds = new Date(upcoming.start_at).getTime() - now;
    urgent = milliseconds >= 0 && milliseconds <= 15 * 60 * 1000;
    if (milliseconds <= 0) {
      headline = "It’s quest time!";
      detail = `${upcoming.title} is ready. Start when you’re ready.`;
      actionLabel = "Open quest";
    } else {
      const minutes = Math.ceil(milliseconds / 60000);
      const timeLeft = minutes >= 60
        ? `${Math.floor(minutes / 60)}h ${minutes % 60}m`
        : `${minutes} min`;
      headline = urgent ? "Get ready—your quest is soon!" : "Your next quest";
      detail = `${upcoming.title} starts in ${timeLeft}.`;
      actionLabel = "See quest";
    }
  } else if (allDone) {
    headline = "You finished today’s quests! 🎉";
    detail = "Amazing work showing up for yourself. Enjoy a well-earned break.";
    actionLabel = "Plan another";
  } else if (tasks.some((task) => task.status === "missed")) {
    headline = "One missed quest doesn’t erase your progress";
    detail = "Make a fresh plan and give the next one a try.";
  }

  return (
    <section className={`next-quest ${urgent ? "urgent" : ""}`} aria-live="polite">
      <div className="next-quest-icon" aria-hidden="true">{urgent ? "⏰" : "🧭"}</div>
      <div className="next-quest-copy">
        <span className="eyebrow">UP NEXT</span>
        <h2>{headline}</h2>
        <p>{detail}</p>
      </div>
      <button
        className="secondary"
        onClick={() => quest
          ? navigate(`/focus/${quest.id}`)
          : navigate("/commitments")}
      >
        {actionLabel}
      </button>
    </section>
  );
}

/* ================= TASK CARD ================= */

function TaskCard({ task, refresh }) {
  const [busy, setBusy] = useState(false);
  const [showEvidence, setShowEvidence] =
    useState(false);
  const [now, setNow] = useState(Date.now());
  const navigate = useNavigate();

  useEffect(() => {
    if (task.status === "completed" || task.status === "missed") {
      return undefined;
    }

    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [task.status]);

  const scheduledEnd = new Date(task.end_at).getTime();
  const dayEnd = new Date(task.day_end_at || task.end_at).getTime();
  const isOpen = task.status === "scheduled" ||
    task.status === "in_progress" ||
    task.status === "paused";
  const isOvertime = now > scheduledEnd && now <= dayEnd;
  const countdownTarget = isOvertime ? dayEnd : scheduledEnd;

  async function action(name) {
    setBusy(true);

    try {
      await api.post(
        `/commitments/${task.id}/action`,
        { action: name }
      );

      refresh();
      return true;
    } catch (error) {
      alert(errorMessage(error));
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`task-card ${task.status}`}>
      <div className="task-time">
        <b>{fmt(task.start_at)}</b>

        <span>{fmt(task.end_at)}</span>
      </div>

      <div className="task-main">
        <div className="task-title-row">
          <div className="task-title-with-category">
            <h3>{task.title}</h3>
            <span className="task-category">
              {CATEGORY_EMOJIS[task.category || "Personal"] || "✨"} {task.category || "Personal"}
            </span>
          </div>

          <div className="task-status-group">
            {task.status === "completed" && (
              <span className="earned-chip">⭐ +50 XP</span>
            )}
            <Status status={task.status} />
          </div>
        </div>

        {task.description && (
          <p className="muted">
            {task.description}
          </p>
        )}

        {isOpen && now <= dayEnd && (
          <div className={`task-deadline-countdown ${isOvertime ? "overtime" : ""}`}>
            <span>{isOvertime ? "Extra time · finish before 11:59 PM" : "Time until planned deadline"}</span>
            <strong>{countdownLabel(countdownTarget, now)}</strong>
          </div>
        )}

        <div className="task-actions">
          {task.status === "scheduled" && (
            <button
              className="primary small"
              disabled={
                busy ||
                now > dayEnd ||
                Date.now() <
                  new Date(task.start_at).getTime()
              }
              onClick={async () => {
                if (await action("start")) navigate(`/focus/${task.id}`);
              }}
            >
              <Play size={15} />
              Start
            </button>
          )}

          {task.status === "in_progress" && (
            <>
              <button
                className="primary small"
                onClick={() => navigate(`/focus/${task.id}`)}
              >
                <Play size={15} />
                Open focus
              </button>
              <button
                className="secondary small"
                disabled={busy}
                onClick={() => action("pause")}
              >
                <Pause size={15} />
                Pause
              </button>

              <EvidenceCapture
                task={task}
                refresh={refresh}
              />
            </>
          )}

          {task.status === "paused" && (
            <>
              <button
                className="primary small"
                onClick={() => navigate(`/focus/${task.id}`)}
              >
                <Play size={15} />
                Continue focus
              </button>

              <EvidenceCapture
                task={task}
                refresh={refresh}
              />
            </>
          )}

          {task.evidence && (
            <button
              className="secondary small"
              onClick={() =>
                setShowEvidence((value) => !value)
              }
            >
              <Eye size={15} />

              {showEvidence
                ? "Hide evidence"
                : "View evidence"}
            </button>
          )}
        </div>

        {showEvidence && task.evidence && (
          <EvidenceView evidence={task.evidence} />
        )}
      </div>
    </div>
  );
}

/* ================= FOCUS SESSION ================= */

function FocusSession() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [runningSince, setRunningSince] = useState(null);
  const [error, setError] = useState("");

  async function loadTask() {
    try {
      const result = await api.get(`/commitments/${taskId}`);
      const current = result.data;
      setTask(current);
      setRunningSince(
        current.status === "in_progress" ? Date.now() : null
      );
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTask();
    const interval = setInterval(() => setNow(Date.now()), 1000);
    const refreshInterval = setInterval(loadTask, 30000);
    return () => {
      clearInterval(interval);
      clearInterval(refreshInterval);
    };
  }, [taskId]);

  async function changeState(action) {
    setBusy(true);
    setError("");
    try {
      const result = await api.post(
        `/commitments/${taskId}/action`,
        { action }
      );
      setTask(result.data);
      setRunningSince(
        result.data.status === "in_progress" ? Date.now() : null
      );
    } catch (actionError) {
      setError(errorMessage(actionError));
    } finally {
      setBusy(false);
    }
  }

  async function submitSession() {
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.append("evidence_type", "session");
      form.append("captured_live", "false");
      const result = await api.post(
        `/commitments/${taskId}/evidence`,
        form
      );
      setTask(result.data);
      setRunningSince(null);
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setBusy(false);
    }
  }

  async function enterFullscreen() {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen?.();
    }
  }

  if (loading) return <div className="empty">Opening your focus session...</div>;
  if (!task) {
    return (
      <div className="focus-shell">
        <div className="focus-card">
          <p className="notice">{error || "Task not found."}</p>
          <button className="secondary" onClick={() => navigate("/")}>Back to today</button>
        </div>
      </div>
    );
  }

  const elapsed = (task.focus_seconds || 0) +
    (runningSince ? Math.floor((now - runningSince) / 1000) : 0);
  const elapsedLabel = `${String(Math.floor(elapsed / 3600)).padStart(2, "0")}:${String(Math.floor(elapsed % 3600 / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;
  const scheduledEnd = new Date(task.end_at).getTime();
  const dayEnd = new Date(task.day_end_at || task.end_at).getTime();
  const canStart = task.status === "scheduled" &&
    Date.now() >= new Date(task.start_at).getTime() &&
    Date.now() <= dayEnd;

  return (
    <div className="focus-shell">
      <div className="focus-topline">
        <span className="brand"><span className="logo-mark">C</span> Commitly focus</span>
        <button className="secondary small" onClick={enterFullscreen}>Enter fullscreen</button>
      </div>
      <div className="focus-card">
        <div className="eyebrow">YOUR COMMITMENT · {fmt(task.start_at)} – {fmt(task.end_at)}</div>
        <h1>{task.title}</h1>
        {task.description && <p className="muted">{task.description}</p>}
        <div className="focus-clock">{elapsedLabel}</div>
        <p className="muted">Focused time · planned deadline {fmt(task.end_at)} · final cutoff {fmt(task.day_end_at || task.end_at)}</p>
        {now > scheduledEnd && now <= dayEnd && task.status !== "completed" && (
          <div className="task-deadline-countdown overtime focus-countdown">
            <span>Extra time · submit your task before the day ends</span>
            <strong>{countdownLabel(dayEnd, now)}</strong>
          </div>
        )}

        {error && <div className="notice">{error}</div>}
        <div className="focus-actions">
          {task.status === "scheduled" && (
            <button className="primary" disabled={!canStart || busy} onClick={() => changeState("start")}>
              <Play size={17} /> {canStart
                ? "Start focus"
                : now > dayEnd
                  ? "Day closed"
                  : `Starts at ${fmt(task.start_at)}`}
            </button>
          )}
          {task.status === "in_progress" && (
            <>
              <button className="secondary" disabled={busy} onClick={() => changeState("pause")}>
                <Pause size={17} /> Pause
              </button>
              <EvidenceCapture task={task} refresh={loadTask} />
              <button className="primary" disabled={busy} onClick={submitSession}>
                <CheckCircle2 size={17} /> Submit session & complete
              </button>
            </>
          )}
          {task.status === "paused" && (
            <>
              <button className="primary" disabled={busy || now > dayEnd} onClick={() => changeState("resume")}>
                <Play size={17} /> Resume focus
              </button>
              <EvidenceCapture task={task} refresh={loadTask} />
              <button className="primary" disabled={busy} onClick={submitSession}>
                <CheckCircle2 size={17} /> Submit session & complete
              </button>
            </>
          )}
          {task.status === "completed" && (
            <div className="focus-complete">
              <div className="celebration-sparkles" aria-hidden="true">🎉 ⭐ 🎈</div>
              <h2>Quest complete!</h2>
              <strong className="celebration-xp">+50 XP earned</strong>
              <p>You showed up for yourself. That’s a real win!</p>
              {task.evidence && <EvidenceView evidence={task.evidence} />}
            </div>
          )}
          {task.status === "missed" && (
            <div className="gentle-missed">
              One missed quest doesn’t erase your progress. Make a fresh plan and try again.
            </div>
          )}
        </div>
        <div className="focus-note">
          Focus mode keeps this task front and center. A browser app cannot prevent switching to other apps.
        </div>
        <button className="subtle focus-back" onClick={() => navigate("/")}>← Back to today</button>
      </div>
    </div>
  );
}

/* ================= STATUS ================= */

function Status({ status }) {
  const map = {
    scheduled: ["Scheduled", "gray"],
    in_progress: ["In progress", "blue"],
    paused: ["Paused", "orange"],
    completed: ["Completed", "green"],
    missed: ["Missed", "red"]
  };

  return (
    <span className={`status ${map[status]?.[1]}`}>
      {map[status]?.[0] || status}
    </span>
  );
}

/* ================= EVIDENCE CAPTURE ================= */

function EvidenceCapture({ task, refresh }) {
  const [kind, setKind] = useState("photo");
  const [stream, setStream] = useState(null);
  const [captured, setCaptured] = useState(null);
  const [busy, setBusy] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  async function openCamera() {
    try {
      const cameraStream =
        await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: kind === "video"
        });

      setStream(cameraStream);
    } catch {
      alert(
        "Camera permission needed. Use localhost or HTTPS."
      );
    }
  }

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }

    return () => {
      stream?.getTracks().forEach(
        (track) => track.stop()
      );
    };
  }, [stream]);

  function capturePhoto() {
    const canvas = canvasRef.current;
    const video = videoRef.current;

    if (!video?.videoWidth) {
      alert("Wait for the camera preview to become ready.");
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    canvas.getContext("2d").drawImage(
      video,
      0,
      0
    );

    canvas.toBlob(
      (blob) => setCaptured(blob),
      "image/jpeg",
      0.9
    );
  }

  function recordVideo() {
    if (!stream) {
      alert("Open the camera first.");
      return;
    }

    const recorder = new MediaRecorder(stream);
    const chunks = [];

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunks.push(event.data);
      }
    };

    recorder.onstop = () => {
      setCaptured(
        new Blob(chunks, {
          type: recorder.mimeType || "video/webm"
        })
      );
    };

    recorder.start();

    setTimeout(() => {
      if (recorder.state === "recording") {
        recorder.stop();
      }
    }, 10000);
  }

  async function submitEvidence() {
    if (!captured) {
      alert("Capture evidence first.");
      return;
    }

    setBusy(true);

    try {
      const form = new FormData();

      form.append("evidence_type", kind);
      form.append("captured_live", "true");

      form.append(
        "file",
        captured,
        kind === "photo"
          ? "capture.jpg"
          : `capture.${captured.type.includes("mp4") ? "mp4" : "webm"}`
      );

      await api.post(
        `/commitments/${task.id}/evidence`,
        form
      );

      stream?.getTracks().forEach(
        (track) => track.stop()
      );

      refresh();
    } catch (error) {
      alert(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="evidence-box">
      <div className="evidence-options">
        <select
          value={kind}
          onChange={(event) => {
            setKind(event.target.value);
            setCaptured(null);
          }}
        >
          <option value="photo">Live photo</option>

          <option value="video">
            Live video (10 seconds)
          </option>

        </select>

        <button
          className="secondary small"
          onClick={openCamera}
        >
          <Camera size={15} />
          Open camera
        </button>
      </div>

      {stream && (
        <>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="camera-preview"
          />

          <canvas ref={canvasRef} hidden />

          {kind === "video" ? (
            <button
              className="secondary small"
              onClick={recordVideo}
            >
              <Video size={15} />
              Record 10 seconds
            </button>
          ) : (
            <button
              className="secondary small"
              onClick={capturePhoto}
            >
              <Camera size={15} />
              Capture
            </button>
          )}
        </>
      )}

      {captured && (
        <div className="captured">
          Evidence captured — ready to submit once.
        </div>
      )}

      <button
        className="primary small"
        disabled={!captured || busy}
        onClick={submitEvidence}
      >
        <CheckCircle2 size={15} />

        {busy
          ? "Submitting..."
          : "Submit evidence & complete"}
      </button>
    </div>
  );
}

/* ================= EVIDENCE VIEW ================= */

function EvidenceView({ evidence }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!evidence.file) return undefined;
    let objectUrl;

    api.get(
      `/evidence/${encodeURIComponent(evidence.file)}`,
      { responseType: "blob" }
    ).then((result) => {
      objectUrl = URL.createObjectURL(result.data);
      setUrl(objectUrl);
    }).catch((loadError) => {
      setError(errorMessage(loadError));
    });

    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [evidence.file]);

  return (
    <div className="evidence-view">
      {evidence.type === "session" ? (
        <div className="session-evidence">
          <CheckCircle2 size={18} />
          Focus session recorded · {Math.floor((evidence.focus_seconds || 0) / 60)} min
        </div>
      ) : error ? (
        <div className="notice">{error}</div>
      ) : !url ? (
        <small>Loading submitted evidence...</small>
      ) : evidence.type === "video" ? (
        <video controls src={url} />
      ) : (
        <img
          src={url}
          alt="Submitted evidence"
        />
      )}

      <small>
        Submitted{" "}
        {new Date(
          evidence.submitted_at
        ).toLocaleString()}
      </small>
    </div>
  );
}

/* ================= COMMITMENTS PAGE ================= */

function Commitments() {
  const [tasks, setTasks] = useState([]);
  const [selectedDay, setSelectedDay] = useState(localDay());
  const [morningAlarmTime, setMorningAlarmTime] = useState("");
  const [morningAlarmEnabled, setMorningAlarmEnabled] = useState(true);
  const [morningAlarmAcknowledgedDay, setMorningAlarmAcknowledgedDay] = useState("");
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsError, setSettingsError] = useState("");
  const [clockNow, setClockNow] = useState(Date.now());

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Personal");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");

  const [start, setStart] = useState(
    dateInput(new Date(Date.now() + 60000))
  );

  const [end, setEnd] = useState(
    dateInput(new Date(Date.now() + 3600000))
  );

  const [error, setError] = useState("");
  const planningTimeReached =
    Boolean(morningAlarmTime) &&
    clockNow >= parseDateTimeInput(
      `${selectedDay}T${morningAlarmTime}`,
      activeTimezone()
    ).getTime();
  const planningUnlocked =
    !settingsLoading &&
    !settingsError &&
    planningTimeReached &&
    (!morningAlarmEnabled || morningAlarmAcknowledgedDay === selectedDay);
  const completedCount = tasks.filter((task) => task.status === "completed").length;
  const inFocusCount = tasks.filter((task) => ["in_progress", "paused"].includes(task.status)).length;
  const visibleTasks = tasks.filter((task) => {
    const matchesCategory = categoryFilter === "All" ||
      (task.category || "Personal") === categoryFilter;
    const matchesStatus = statusFilter === "all" ||
      (statusFilter === "focus" && ["in_progress", "paused"].includes(task.status)) ||
      (statusFilter === "ready" && task.status === "scheduled") ||
      task.status === statusFilter;
    const searchText = `${task.title} ${task.description || ""} ${task.category || "Personal"}`.toLowerCase();
    return matchesCategory && matchesStatus && searchText.includes(search.trim().toLowerCase());
  });

  async function load() {
    try {
      const result = await api.get(
        "/commitments",
        {
          params: {
            day: selectedDay
          }
        }
      );
      setTasks(result.data);
      setError("");
    } catch (loadError) {
      setError(`This day's plan couldn't be refreshed: ${errorMessage(loadError)}`);
    }
  }

  async function loadPlanningSettings() {
    setSettingsLoading(true);
    setSettingsError("");
    try {
      const result = await api.get("/settings");
      if (!result.data.morning_alarm_time) {
        throw new Error("Morning alarm time is missing from settings.");
      }
      setMorningAlarmTime(result.data.morning_alarm_time);
      setMorningAlarmEnabled(result.data.morning_alarm);
      setMorningAlarmAcknowledgedDay(result.data.morning_alarm_acknowledged_day || "");
    } catch (loadError) {
      setSettingsError(errorMessage(loadError));
    } finally {
      setSettingsLoading(false);
    }
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, [selectedDay]);

  useEffect(() => {
    loadPlanningSettings();
    let previousDay = localDay();
    const interval = setInterval(() => {
      const currentDay = localDay();
      if (currentDay === previousDay) return;

      previousDay = currentDay;
      setSelectedDay(currentDay);
      const nextStart = new Date(Date.now() + 60000);
      setStart(dateInput(nextStart));
      setEnd(dateInput(new Date(nextStart.getTime() + 3600000)));
    }, 10000);
    return () => {
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => setClockNow(Date.now()), 10000);
    return () => clearInterval(interval);
  }, []);

  async function acknowledgePlanningAlarm() {
    setError("");
    try {
      const result = await api.post("/settings/morning-alarm/acknowledge");
      setMorningAlarmAcknowledgedDay(result.data.day);
    } catch (acknowledgeError) {
      setError(errorMessage(acknowledgeError));
    }
  }

  async function addCommitment(event) {
    event.preventDefault();

    setError("");

    try {
      if (!planningUnlocked) {
        setError("Today's plan isn't open yet. Check the planning time and morning alarm.");
        return;
      }

      if (start.slice(0, 10) !== selectedDay || end.slice(0, 10) !== selectedDay) {
        setError("Start and planned end must be on the selected day.");
        return;
      }

      await api.post(
        "/commitments",
        {
          title,
          description,
          category,
          start_at: parseDateTimeInput(start, activeTimezone()).toISOString(),
          end_at: parseDateTimeInput(end, activeTimezone()).toISOString(),
          day: selectedDay
        }
      );

      setTitle("");
      setDescription("");
      setCategory("Personal");

      await load();
    } catch (error) {
      setError(errorMessage(error));
    }
  }

  const selectedDayLabel = formatDayLabel(selectedDay, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  });

  return (
    <>
      <PageTitle
        title="Commitments"
        subtitle="Make a fresh plan for today when your planning time arrives."
      />

      <div className="commitment-day-switcher">
        <div>
          <span className="progress-eyebrow">TODAY'S FRESH PLAN</span>
          <strong>{selectedDayLabel}</strong>
        </div>
        <span className="commitment-planning-time">
          <AlarmClock size={15} />
          Planning opens at {morningAlarmTime || "—"}
        </span>
      </div>

      <div className="two-col">
        <form
          className="panel create-form"
          onSubmit={addCommitment}
        >
          <h2>
            <Plus size={19} />
            New commitment
          </h2>

          {settingsLoading ? (
            <div className="commitment-planning-notice">Checking your morning alarm schedule…</div>
          ) : settingsError ? (
            <div className="commitment-planning-notice is-error">
              <span>Today's plan is locked because alarm settings couldn't load: {settingsError}</span>
              <button type="button" className="secondary small" onClick={loadPlanningSettings}>Try again</button>
            </div>
          ) : !planningUnlocked ? (
            <div className="commitment-planning-notice">
              <span>
                🌅 Your plan opens at {morningAlarmTime}.
                {planningTimeReached && morningAlarmEnabled
                  ? " Acknowledge your morning alarm to continue."
                  : ""}
              </span>
              {planningTimeReached &&
                morningAlarmEnabled &&
                morningAlarmAcknowledgedDay !== selectedDay && (
                  <button
                    type="button"
                    className="secondary small"
                    onClick={acknowledgePlanningAlarm}
                  >
                    Acknowledge and open today's plan
                  </button>
                )}
            </div>
          ) : (
            <div className="commitment-planning-notice is-ready">
              <span>✨ Today's plan is open. Pick your quests and focus on one at a time.</span>
            </div>
          )}

          <fieldset
            className="commitment-form-fields"
            disabled={!planningUnlocked || settingsLoading || Boolean(settingsError)}
          >
          <div className="template-section">
            <p className="muted tiny">Quick-start a student quest</p>
            <div className="template-list">
              {TASK_TEMPLATES.map(([emoji, templateTitle, templateCategory, minutes, templateDescription]) => (
                <button
                  className="template-chip"
                  key={templateTitle}
                  type="button"
                  onClick={() => {
                    let templateStart = parseDateTimeInput(
                      `${selectedDay}T${start.slice(11, 16)}`,
                      activeTimezone()
                    );
                    if (selectedDay === localDay() && templateStart.getTime() < Date.now()) {
                      templateStart = new Date(Date.now() + 60000);
                    }
                    const templateLimit = new Date(endOfLocalDay(selectedDay)).getTime();
                    setTitle(templateTitle);
                    setDescription(templateDescription);
                    setCategory(templateCategory);
                    setStart(dateInput(templateStart));
                    setEnd(dateInput(new Date(Math.min(
                      templateStart.getTime() + minutes * 60000,
                      templateLimit
                    ))));
                  }}
                >
                  <span>{emoji}</span> {templateTitle}
                </button>
              ))}
            </div>
          </div>

          <label>
            Task title
            <input
              required
              maxLength="160"
              value={title}
              onChange={(event) =>
                setTitle(event.target.value)
              }
              placeholder="e.g. Study SQL for 45 minutes"
            />
          </label>

          <label>
            Subject or activity
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              {TASK_CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {CATEGORY_EMOJIS[item]} {item}
                </option>
              ))}
            </select>
          </label>

          <label>
            Description (optional)
            <textarea
              value={description}
              onChange={(event) =>
                setDescription(event.target.value)
              }
              placeholder="What does done look like?"
            />
          </label>

          <div className="form-row">
            <label>
              Exact start time
              <input
                type="datetime-local"
                required
                value={start}
                min={`${selectedDay}T00:00`}
                max={`${selectedDay}T23:59`}
                onChange={(event) =>
                  setStart(event.target.value)
                }
              />
            </label>

            <label>
              Planned end
              <input
                type="datetime-local"
                required
                value={end}
                min={start}
                max={`${selectedDay}T23:59`}
                onChange={(event) =>
                  setEnd(event.target.value)
                }
              />
            </label>
          </div>

          <p className="muted tiny">
            Start at the scheduled time or later. If your planned end passes,
            you can still finish and submit evidence before 11:59 PM.
          </p>

          {error && (
            <div className="notice">{error}</div>
          )}

          <button className="primary wide">
            <Plus size={17} />
            Add commitment
          </button>
          </fieldset>
        </form>

        <div>
          <div className="commitments-today-card">
            <div className="commitments-today-heading">
              <span className="commitments-today-mascot">🗺️</span>
              <div>
                <small>QUEST BOARD · TODAY</small>
                <strong>{completedCount} of {tasks.length} complete</strong>
              </div>
              <span className="commitments-focus-count">{inFocusCount} in focus</span>
            </div>
            <div className="commitments-progress-track">
              <span style={{ width: `${tasks.length ? completedCount / tasks.length * 100 : 0}%` }} />
            </div>
            <p>{tasks.length ? "Keep going — every finished quest is a little win." : "Add a quest to start your daily adventure."}</p>
          </div>

          <div className="section-heading compact">
            <h2>
              Today's plan
              <span className="count">
                {tasks.length}
              </span>
            </h2>
          </div>

          <div className="commitment-filters">
            <div className="commitment-filter-tabs" role="group" aria-label="Filter tasks by status">
              {[
                ["all", "All"],
                ["ready", "Ready"],
                ["focus", "In focus"],
                ["completed", "Done"],
                ["missed", "Missed"]
              ].map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  className={statusFilter === value ? "active" : ""}
                  aria-pressed={statusFilter === value}
                  onClick={() => setStatusFilter(value)}
                >
                  {label}
                  <span>{value === "all"
                    ? tasks.length
                    : value === "ready"
                      ? tasks.filter((task) => task.status === "scheduled").length
                      : value === "focus"
                        ? inFocusCount
                        : tasks.filter((task) => task.status === value).length}</span>
                </button>
              ))}
            </div>
            <div className="commitment-filter-fields">
              <input
                type="search"
                aria-label="Search today's tasks"
                placeholder="Search quests..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <select
                aria-label="Filter tasks by subject or activity"
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
              >
                <option value="All">All activities</option>
                {TASK_CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {CATEGORY_EMOJIS[item]} {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {visibleTasks.length ? (
            <div className="task-list">
              {visibleTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  refresh={load}
                />
              ))}
            </div>
          ) : (
            <div className="empty-card small-empty">
              <h3>{tasks.length ? "No matching quests" : "No tasks planned yet"}</h3>
              <p>{tasks.length ? "Try another search or filter to see more tasks." : "Create your first commitment."}</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

/* ================= PAGE TITLE ================= */

function PageTitle({ title, subtitle }) {
  return (
    <div className="page-title">
      <h1>{title}</h1>
      <p className="muted">{subtitle}</p>
    </div>
  );
}

function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="empty-card">
      <div className="empty-icon">
        <X />
      </div>
      <h3>Page not found</h3>
      <p>This page may have moved. Return home to continue planning your day.</p>
      <button className="primary" onClick={() => navigate("/")}>
        Back to home
      </button>
    </div>
  );
}

/* ================= PROGRESS PAGE ================= */

function Progress() {
  const [progress, setProgress] = useState(null);
  const [rangeDays, setRangeDays] = useState(14);
  const [loadError, setLoadError] = useState("");

  async function loadProgress() {
    setLoadError("");

    try {
      const result = await api.get("/progress");
      setProgress(result.data);
    } catch (error) {
      setLoadError(errorMessage(error));
    }
  }

  useEffect(() => {
    loadProgress();
  }, []);

  if (loadError) {
    return (
      <div className="panel progress-error">
        <span className="progress-error-icon">🧭</span>
        <h2>We couldn't load your progress</h2>
        <p>{loadError}</p>
        <button className="primary" onClick={loadProgress}>Try again</button>
      </div>
    );
  }

  if (!progress) {
    return <div className="empty progress-loading">Loading your wins...</div>;
  }

  const categories = progress.categories || {};
  const dailyData = progress.days || {};
  const chartEntries = Array.from({ length: rangeDays }, (_, index) => {
    const day = addCalendarDays(
      localDay(),
      index - (rangeDays - 1)
    );
    return [day, dailyData[day] || { total: 0, completed: 0 }];
  });
  const completedInRange = chartEntries.reduce((sum, [, data]) => sum + data.completed, 0);
  const totalInRange = chartEntries.reduce((sum, [, data]) => sum + data.total, 0);
  const perfectDays = chartEntries.filter(([, data]) => data.total > 0 && data.completed === data.total).length;
  const topSubject = Object.entries(categories)
    .sort(([, first], [, second]) => second.completed - first.completed)
    .find(([, data]) => data.completed > 0);
  const encouragement = progress.total === 0
    ? "Your first quest is waiting. Add a task and start building your story!"
    : progress.completion_rate >= 80
      ? "Amazing consistency! You're showing up for your goals."
      : progress.completion_rate >= 50
        ? "You're building momentum. Every finished task is a win!"
        : "Small steps count. Pick one task and give it a try!";

  return (
    <>
      <PageTitle
        title="Progress"
        subtitle="Look how far you’ve come. Every little win counts!"
      />

      <section className="progress-hero">
        <div className="progress-hero-copy">
          <span className="progress-eyebrow">YOUR GROWING STORY</span>
          <h2>{progress.total ? "You're making progress!" : "Your journey starts here!"}</h2>
          <p>{encouragement}</p>
          <div className="progress-hero-stats">
            <span>⭐ <strong>{progress.completed}</strong> quests completed</span>
            <span>🌈 <strong>{perfectDays}</strong> perfect days in this view</span>
          </div>
        </div>
        <div
          className="progress-dial"
          style={{ "--progress-value": `${progress.completion_rate}%` }}
          role="progressbar"
          aria-label="All-time completion rate"
          aria-valuenow={progress.completion_rate}
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <div>
            <strong>{progress.completion_rate}%</strong>
            <span>complete</span>
          </div>
        </div>
        <span className="progress-hero-mascot" aria-hidden="true">🏆</span>
      </section>

      <div className="stats-grid">
        <Stat
          title="All commitments"
          value={progress.total}
          icon={CalendarDays}
        />

        <Stat
          title="Completed"
          value={progress.completed}
          icon={CheckCircle2}
        />

        <Stat
          title="Missed"
          value={progress.missed}
          icon={Clock}
        />

        <Stat
          title="Completion rate"
          value={`${progress.completion_rate}%`}
          icon={ChartNoAxesColumn}
        />
      </div>

      <section className="panel progress-chart-panel">
        <div className="progress-panel-heading">
          <div>
            <span className="progress-eyebrow">A LITTLE BETTER EACH DAY</span>
            <h2>Daily quest wins</h2>
            <p>{completedInRange} of {totalInRange} planned tasks completed in this view</p>
          </div>
          <div className="progress-range-toggle" role="group" aria-label="Choose chart range">
            {[7, 14, 30].map((days) => (
              <button
                key={days}
                type="button"
                className={rangeDays === days ? "active" : ""}
                aria-pressed={rangeDays === days}
                onClick={() => setRangeDays(days)}
              >
                {days} days
              </button>
            ))}
          </div>
        </div>

        <div className="progress-chart-scroll">
          <div
            className="progress-chart"
            style={{
              gridTemplateColumns: `repeat(${rangeDays}, minmax(0, 1fr))`,
              minWidth: `${rangeDays * 32}px`
            }}
          >
            {chartEntries.map(([day, data]) => {
              const percent = data.total
                ? Math.round(data.completed / data.total * 100)
                : 0;
              const label = formatDayLabel(day, {
                weekday: "short"
              });

              return (
                <div className="progress-day" key={day}>
                  <span className="progress-day-value">{data.total ? `${data.completed}/${data.total}` : "—"}</span>
                  <div
                    className="progress-bar-track"
                    title={`${day}: ${data.completed} of ${data.total} tasks complete`}
                  >
                    <div className="progress-bar-fill" style={{ height: `${percent}%` }} />
                  </div>
                  <small>{label}</small>
                  <small className="progress-day-date">{day.slice(5)}</small>
                </div>
              );
            })}
          </div>
        </div>
        <div className="progress-chart-legend">
          <span><i /> Tasks completed each day</span>
          <span>{rangeDays} day view</span>
        </div>
      </section>

      <section className="progress-insights">
        <article className="progress-insight-card insight-sunshine">
          <span>🌟</span>
          <div>
            <small>PERFECT DAYS</small>
            <strong>{perfectDays}</strong>
            <p>Every planned task done</p>
          </div>
        </article>
        <article className="progress-insight-card insight-peach">
          <span>🚀</span>
          <div>
            <small>THIS {rangeDays} DAYS</small>
            <strong>{completedInRange}</strong>
            <p>Quests completed</p>
          </div>
        </article>
        <article className="progress-insight-card insight-lavender">
          <span>{topSubject ? CATEGORY_EMOJIS[topSubject[0]] || "✨" : "🎯"}</span>
          <div>
            <small>TOP SUBJECT</small>
            <strong>{topSubject ? topSubject[0] : "Your choice"}</strong>
            <p>{topSubject ? `${topSubject[1].completed} quests completed` : "Complete a task to begin"}</p>
          </div>
        </article>
      </section>

      <section className="panel study-skill-tree">
        <div className="subject-panel-heading">
          <div>
            <span className="progress-eyebrow">YOUR STUDY SKILL TREE</span>
            <h2>Grow a little stronger in every subject</h2>
            <p className="muted">Finished quests grow real subject ranks: Explorer, Practitioner, Scholar, and Master.</p>
          </div>
          <span className="study-skill-tree-mark" aria-hidden="true">🌳</span>
        </div>
        <div className="study-skill-grid">
          {STUDY_SKILLS.map(([subject, emoji]) => {
            const data = categories[subject] || { total: 0, completed: 0 };
            const skill = getStudySkillProgress(data.completed);
            const completion = data.total
              ? Math.round(data.completed / data.total * 100)
              : 0;

            return (
              <article
                className={`study-skill-card ${skill.mastered ? "mastered" : ""}`}
                key={subject}
              >
                <span className="study-skill-icon" aria-hidden="true">{emoji}</span>
                <div className="study-skill-content">
                  <div className="study-skill-heading">
                    <strong>{subject}</strong>
                    <span>LVL {skill.level}</span>
                  </div>
                  <div className="study-skill-rank">{skill.rank}</div>
                  <small className="study-skill-count">
                    {data.completed} of {data.total} quests complete · {completion}%
                  </small>
                  <div
                    className="study-skill-track"
                    role="progressbar"
                    aria-label={`${subject} ${skill.rank} rank progress`}
                    aria-valuenow={skill.progress}
                    aria-valuemin="0"
                    aria-valuemax="100"
                  >
                    <span style={{ width: `${skill.progress}%` }} />
                  </div>
                  <small className="study-skill-next">
                    {skill.mastered
                      ? "Master rank reached!"
                      : `${skill.remaining} more to ${["Explorer", "Practitioner", "Scholar", "Master"][skill.level]} rank`}
                  </small>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}

/* ================= HISTORY PAGE ================= */

function HistoryPage() {
  const [rows, setRows] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState(() => localDay());
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const [year, month] = localDay().split("-").map(Number);
    return new Date(Date.UTC(year, month - 1, 1, 12));
  });

  async function loadHistory() {
    setLoading(true);
    setLoadError("");
    try {
      const result = await api.get("/history", { params: { limit: 500 } });
      setRows(result.data);
    } catch (error) {
      setLoadError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  const taskCountsByDay = useMemo(() => {
    return rows.reduce((counts, task) => {
      counts[task.day] = (counts[task.day] || 0) + 1;
      return counts;
    }, {});
  }, [rows]);

  const calendarDays = useMemo(() => {
    const year = calendarMonth.getUTCFullYear();
    const month = calendarMonth.getUTCMonth();
    const firstWeekday = new Date(Date.UTC(year, month, 1, 12)).getUTCDay();
    const dayCount = new Date(Date.UTC(year, month + 1, 0, 12)).getUTCDate();

    return {
      firstWeekday,
      days: Array.from({ length: dayCount }, (_, index) => {
        const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(index + 1).padStart(2, "0")}`;
        return { date: new Date(Date.UTC(year, month, index + 1, 12)), key };
      })
    };
  }, [calendarMonth]);

  const today = localDay();
  const [todayYear, todayMonth] = today.split("-").map(Number);
  const isCurrentOrFutureMonth =
    calendarMonth.getUTCFullYear() > todayYear ||
    (calendarMonth.getUTCFullYear() === todayYear &&
      calendarMonth.getUTCMonth() >= todayMonth - 1);
  const selectedDayRows = rows.filter((task) => task.day === selectedDay);

  const filteredRows = rows.filter((task) => {
    const matchesStatus = statusFilter === "all" ||
      (statusFilter === "focus" && ["in_progress", "paused"].includes(task.status)) ||
      task.status === statusFilter;
    const text = `${task.title} ${task.description || ""} ${task.category || ""}`.toLowerCase();
    return task.day === selectedDay &&
      matchesStatus &&
      text.includes(search.trim().toLowerCase());
  });

  const grouped = useMemo(() => {
    return filteredRows.reduce((acc, task) => {
      acc[task.day] = acc[task.day] || [];

      acc[task.day].push(task);

      return acc;
    }, {});
  }, [filteredRows]);

  const completedCount = selectedDayRows.filter((task) => task.status === "completed").length;
  const missedCount = selectedDayRows.filter((task) => task.status === "missed").length;

  return (
    <>
      <PageTitle
        title="History"
        subtitle="Celebrate your wins and revisit the moments you captured."
      />

      {loadError ? (
        <div className="empty-card history-error">
          <h3>History couldn't load</h3>
          <p>{loadError}</p>
          <button type="button" className="secondary" onClick={loadHistory}>Try again</button>
        </div>
      ) : loading ? (
        <div className="empty-card history-loading">Gathering your past quests...</div>
      ) : (
        <>
          <div className="history-summary">
            <div className="history-summary-card history-summary-total">
              <span>🗂️</span><div><small>ALL QUESTS</small><strong>{selectedDayRows.length}</strong></div>
            </div>
            <div className="history-summary-card history-summary-wins">
              <span>🏆</span><div><small>COMPLETED</small><strong>{completedCount}</strong></div>
            </div>
            <div className="history-summary-card history-summary-lessons">
              <span>🌱</span><div><small>TRY AGAIN</small><strong>{missedCount}</strong></div>
            </div>
          </div>

          <section className="history-calendar" aria-label="Choose a day to view tasks">
            <div className="history-calendar-header">
              <div>
                <h2>Quest calendar</h2>
                <p>Pick a date to see that day’s tasks.</p>
              </div>
              <div className="history-calendar-controls">
                <button
                  type="button"
                  className="history-calendar-arrow"
                  aria-label="Previous month"
                  onClick={() => setCalendarMonth((month) =>
                    new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() - 1, 1, 12))
                  )}
                >
                  ‹
                </button>
                <strong>
                  {calendarMonth.toLocaleDateString([], {
                    timeZone: "UTC",
                    month: "long",
                    year: "numeric"
                  })}
                </strong>
                <button
                  type="button"
                  className="history-calendar-arrow"
                  aria-label="Next month"
                  disabled={isCurrentOrFutureMonth}
                  onClick={() => setCalendarMonth((month) =>
                    new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1, 12))
                  )}
                >
                  ›
                </button>
                <button
                  type="button"
                  className="history-calendar-today"
                  onClick={() => {
                    setSelectedDay(today);
                    setCalendarMonth(new Date(Date.UTC(todayYear, todayMonth - 1, 1, 12)));
                  }}
                >
                  Today
                </button>
              </div>
            </div>
            <div className="history-calendar-grid" aria-label="Calendar dates">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((weekday) => (
                <span className="history-calendar-weekday" key={weekday}>{weekday}</span>
              ))}
              {Array.from({ length: calendarDays.firstWeekday }, (_, index) => (
                <span className="history-calendar-empty" key={`empty-${index}`} aria-hidden="true" />
              ))}
              {calendarDays.days.map(({ date, key }) => {
                const count = taskCountsByDay[key] || 0;
                const isSelected = selectedDay === key;
                const isToday = today === key;
                return (
                  <button
                    type="button"
                    key={key}
                    className={[
                      "history-calendar-date",
                      isSelected ? "selected" : "",
                      isToday ? "today" : "",
                      count ? "has-tasks" : ""
                    ].filter(Boolean).join(" ")}
                    aria-label={`${formatDayLabel(key, {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                      year: "numeric"
                    })}, ${count} ${count === 1 ? "task" : "tasks"}`}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedDay(key)}
                  >
                    <span>{date.getUTCDate()}</span>
                    {count > 0 && <small>{count}</small>}
                  </button>
                );
              })}
            </div>
          </section>

          <div className="history-toolbar">
            <div className="history-filter-tabs" role="group" aria-label="Filter history by status">
              {[
                ["all", "All"],
                ["completed", "Completed"],
                ["missed", "Missed"],
                ["focus", "In focus"],
                ["scheduled", "Planned"]
              ].map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  className={statusFilter === value ? "active" : ""}
                  aria-pressed={statusFilter === value}
                  onClick={() => setStatusFilter(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            <input
              type="search"
              aria-label="Search task history"
              placeholder="Search past quests..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          {Object.keys(grouped).length === 0 ? (
        <div className="empty-card">
          <h3>
            {!rows.length
              ? "No history yet"
              : !selectedDayRows.length
                ? "No quests for this day yet"
                : "No quests match these filters"}
          </h3>
          <p>
            {!rows.length
              ? "Your past commitments and submitted evidence will appear here."
              : !selectedDayRows.length
                ? "Choose another date to revisit that day’s tasks."
                : "Try a different search or status."}
          </p>
        </div>
      ) : (
        Object.entries(grouped)
          .sort(([a], [b]) => b.localeCompare(a))
          .map(([day, tasks]) => (
            <section className="history-day" key={day}>
              <div className="history-day-heading">
                <h2>
                  {formatDayLabel(day, {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                    year: "numeric"
                  })}
                </h2>
                <span>{tasks.filter((task) => task.status === "completed").length} / {tasks.length} done</span>
              </div>

              <div className="task-list">
                {tasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    refresh={() => {}}
                  />
                ))}
              </div>
            </section>
          ))
          )}
        </>
      )}
    </>
  );
}

/* ================= PROFILE ================= */

function Profile({ user, setUser }) {
  const [name, setName] = useState(
    user?.name || ""
  );

  const [timezone, setTimezone] = useState(
    user?.timezone || "Asia/Kolkata"
  );

  const [note, setNote] = useState("");
  const [noteIsError, setNoteIsError] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [profileProgress, setProfileProgress] = useState(null);
  const [progressError, setProgressError] = useState("");
  const avatarInput = useRef(null);

  useEffect(() => {
    api.get("/progress")
      .then((result) => setProfileProgress(result.data))
      .catch((error) => setProgressError(errorMessage(error)));
  }, []);

  async function chooseAvatar(emoji) {
    if (saving) return;
    setAvatarBusy(true);
    setNote("");

    try {
      const result = await api.patch("/me", {
        avatar_emoji: emoji
      });
      setUser(result.data);
      setNoteIsError(false);
      setNote("Your new character is saved!");
    } catch (error) {
      setNoteIsError(true);
      setNote(errorMessage(error));
    } finally {
      setAvatarBusy(false);
    }
  }

  async function uploadAvatar(event) {
    const image = event.target.files?.[0];
    if (!image) return;
    if (saving) {
      event.target.value = "";
      return;
    }

    if (image.size > 5 * 1024 * 1024) {
      setNoteIsError(true);
      setNote("Choose an image smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    setAvatarBusy(true);
    setNote("");
    const form = new FormData();
    form.append("file", image);

    try {
      const result = await api.post("/me/avatar", form);
      setUser(result.data);
      setNoteIsError(false);
      setNote("Your profile picture is saved!");
    } catch (error) {
      setNoteIsError(true);
      setNote(errorMessage(error));
    } finally {
      setAvatarBusy(false);
      event.target.value = "";
    }
  }

  async function save(event) {
    event.preventDefault();
    const normalizedName = name.trim();
    if (normalizedName.length < 2) {
      setNoteIsError(true);
      setNote("Enter a name with at least 2 characters.");
      return;
    }
    if (avatarBusy) {
      setNoteIsError(true);
      setNote("Wait for your profile picture to finish saving.");
      return;
    }

    setSaving(true);
    setNote("");

    try {
      const result = await api.patch(
        "/me",
        {
          name: normalizedName,
          timezone
        }
      );

      setUser(result.data);
      setName(result.data.name);
      setTimezone(result.data.timezone);

      setNoteIsError(false);
      setNote("Profile updated.");
    } catch (error) {
      setNoteIsError(true);
      setNote(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  const profileXp = (profileProgress?.completed || 0) * 50;
  const profileLevel = Math.floor(profileXp / 250) + 1;
  const levelProgress = profileXp % 250 / 250 * 100;

  return (
    <>
      <PageTitle
        title="Profile"
        subtitle="Your character, your journey, your little wins."
      />

      <section className="profile-adventure-card">
        <div className="profile-adventure-copy">
          <span className="progress-eyebrow">YOUR COMMITLY ADVENTURE</span>
          <h2>Keep growing, {user?.name?.split(" ")[0] || "friend"}!</h2>
          <p>Every task you finish helps your character level up.</p>
        </div>
        <div className="profile-level-badge">
          <span>⭐</span>
          <div><small>YOUR LEVEL</small><strong>{profileLevel}</strong></div>
        </div>
        <div className="profile-xp-track">
          <div className="profile-xp-label"><span>Level {profileLevel} progress</span><strong>{profileXp % 250} / 250 XP</strong></div>
          <div className="profile-xp-meter"><span style={{ width: `${levelProgress}%` }} /></div>
        </div>
      </section>

      <div className="profile-record-grid">
        <div><span>🎯</span><small>QUESTS COMPLETED</small><strong>{profileProgress?.completed ?? "—"}</strong></div>
        <div><span>✨</span><small>XP EARNED</small><strong>{profileProgress ? profileXp : "—"}</strong></div>
        <div><span>📅</span><small>MEMBER SINCE</small><strong>{user?.created_at ? new Date(user.created_at).toLocaleDateString([], { month: "short", year: "numeric" }) : "Today"}</strong></div>
      </div>
      {progressError && <p className="muted profile-progress-note">Progress summary unavailable: {progressError}</p>}

      <form
        className="panel settings-form profile-settings-form"
        onSubmit={save}
      >
        <div className="profile-picture-editor">
          <AvatarBadge user={user} size="profile-avatar" />
          <div className="profile-picture-copy">
            <div className="eyebrow">YOUR LITTLE CORNER</div>
            <h2>Choose your character!</h2>
            <p className="muted">Pick a favorite or upload your own picture.</p>
            <input
              ref={avatarInput}
              className="visually-hidden"
              type="file"
              accept="image/png,image/jpeg,image/gif,image/webp"
              onChange={uploadAvatar}
            />
            <button
              type="button"
              className="secondary small"
              disabled={avatarBusy || saving}
              onClick={() => avatarInput.current?.click()}
            >
              <Camera size={15} />
              {avatarBusy ? "Saving..." : "Upload a picture"}
            </button>
          </div>
        </div>

        <div className="avatar-picker" aria-label="Choose a character avatar">
          {AVATAR_CHOICES.map(([emoji, label]) => (
            <button
              key={emoji}
              type="button"
              className={`avatar-choice ${user?.avatar_emoji === emoji && !user?.avatar_file ? "selected" : ""}`}
              aria-label={`Choose ${label}`}
              aria-pressed={user?.avatar_emoji === emoji && !user?.avatar_file}
              disabled={avatarBusy || saving}
              onClick={() => chooseAvatar(emoji)}
            >
              <span aria-hidden="true">{emoji}</span>
              <small>{label}</small>
            </button>
          ))}
        </div>

        <label>
          Full name
          <input
            value={name}
            required
            minLength="2"
            maxLength="80"
            disabled={saving}
            onChange={(event) =>
              setName(event.target.value)
            }
          />
        </label>

        <label>
          Email address
          <input
            value={user?.email || ""}
            disabled
          />
        </label>

        <label>
          Timezone
          <select
            value={timezone}
            disabled={saving}
            onChange={(event) =>
              setTimezone(event.target.value)
            }
          >
            <option>Asia/Kolkata</option>
            <option>UTC</option>
            <option>Asia/Dubai</option>
            <option>Europe/London</option>
            <option>America/New_York</option>
          </select>
        </label>

        {note && (
          <div className={noteIsError ? "notice" : "profile-success"}>{note}</div>
        )}

        <button className="primary" disabled={saving || avatarBusy}>
          {saving ? "Saving..." : "Save profile"}
        </button>
      </form>
    </>
  );
}

/* ================= SETTINGS ================= */

function SettingsPage({ user, setUser, theme, setTheme, adventureMode, setAdventureMode }) {
  const [settings, setSettings] = useState({
    morning_alarm: true,
    morning_alarm_time: "06:00",
    task_alarms: true,
    notifications: true,
    timezone: "Asia/Kolkata"
  });

  const [note, setNote] = useState("");
  const [noteIsError, setNoteIsError] = useState(false);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsLoadError, setSettingsLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState(
    typeof window !== "undefined" && "Notification" in window
      ? Notification.permission
      : "unsupported"
  );

  async function loadSettings() {
    setSettingsLoading(true);
    setSettingsLoadError(false);
    try {
      const result = await api.get("/settings");
      setSettings(result.data);
      setNote("");
    } catch (error) {
      setSettingsLoadError(true);
      setNoteIsError(true);
      setNote(`Settings couldn't be loaded: ${errorMessage(error)}`);
    } finally {
      setSettingsLoading(false);
    }
  }

  useEffect(() => {
    loadSettings();
  }, []);

  async function save() {
    setSaving(true);
    setNote("");

    try {
      const result = await api.put(
        "/settings",
        settings
      );

      setUser({ ...user, timezone: result.data.timezone });
      setNoteIsError(false);
      setNote("Settings saved.");
    } catch (error) {
      setNoteIsError(true);
      setNote(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function enableNotifications() {
    if (!("Notification" in window)) {
      setNotificationPermission("unsupported");
      setNoteIsError(true);
      setNote("This browser does not support desktop notifications.");
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
      setNoteIsError(permission !== "granted");
      setNote(permission === "granted"
        ? "Browser notifications are enabled."
        : permission === "denied"
          ? "Notifications are blocked. Allow them in your browser's site settings."
          : "Notification permission was not granted.");
    } catch (error) {
      setNoteIsError(true);
      setNote(errorMessage(error));
    }
  }

  return (
    <>
      <PageTitle
        title="Settings"
        subtitle="Make your reminders work the way you do."
      />

      <div className="settings-page-grid">
        <div className="panel settings-form settings-main-card">
          <div className="settings-section-title">
            <span><Sparkles size={21} /></span>
            <div><h2>Your study vibe</h2><p>Make Commitly feel right for your next quest.</p></div>
          </div>

          <div className="theme-picker" role="group" aria-label="Choose light or dark appearance">
            <button
              type="button"
              className={theme === "light" ? "active" : ""}
              aria-pressed={theme === "light"}
              onClick={() => setTheme("light")}
            >
              <Sun size={17} /> Light
            </button>
            <button
              type="button"
              className={theme === "dark" ? "active" : ""}
              aria-pressed={theme === "dark"}
              onClick={() => setTheme("dark")}
            >
              <Moon size={17} /> Dark
            </button>
          </div>

          <label className="settings-toggle-card adventure-toggle">
            <span className="settings-toggle-copy">
              <strong>Adventure effects</strong>
              <small>Give quests and earned badges an extra game-like glow.</small>
            </span>
            <input
              type="checkbox"
              checked={adventureMode}
              onChange={(event) => setAdventureMode(event.target.checked)}
            />
          </label>

          <div className="settings-section-title">
            <span>⏰</span>
            <div><h2>Alarms & reminders</h2><p>Choose what helps you stay on track.</p></div>
          </div>

          {[
            ["morning_alarm", "Morning alarm", "A gentle nudge to begin your day."],
            ["task_alarms", "Task alarms", "Get a reminder when a quest is ready."],
            ["notifications", "Browser notifications", "Show reminders outside the app tab."]
          ].map(([key, label, description]) => (
            <label className="settings-toggle-card" key={key}>
              <span className="settings-toggle-copy"><strong>{label}</strong><small>{description}</small></span>
              <input
                type="checkbox"
                checked={!!settings[key]}
                onChange={(event) => setSettings({
                  ...settings,
                  [key]: event.target.checked
                })}
              />
            </label>
          ))}

          <div className="settings-fields">
            <label>
              <span>Morning alarm time</span>
              <input
                type="time"
                value={settings.morning_alarm_time || "06:00"}
                disabled={!settings.morning_alarm}
                onChange={(event) => setSettings({
                  ...settings,
                  morning_alarm_time: event.target.value
                })}
              />
            </label>

            <label>
              <span>Your timezone</span>
              <select
                value={settings.timezone || "Asia/Kolkata"}
                onChange={(event) => setSettings({
                  ...settings,
                  timezone: event.target.value
                })}
              >
                <option>Asia/Kolkata</option>
                <option>UTC</option>
                <option>Asia/Dubai</option>
                <option>Europe/London</option>
                <option>America/New_York</option>
              </select>
            </label>
          </div>

          {note && <div className={noteIsError ? "notice" : "profile-success"}>{note}</div>}
          {settingsLoadError && (
            <button type="button" className="secondary" onClick={loadSettings}>
              Try loading settings again
            </button>
          )}

          <button
            type="button"
            className="primary settings-save-button"
            disabled={saving || settingsLoading || settingsLoadError}
            onClick={save}
          >
            {saving ? "Saving..." : settingsLoading ? "Loading settings..." : settingsLoadError ? "Settings unavailable" : "Save my settings"}
          </button>
        </div>

        <aside className="settings-side-column">
          <section className="settings-notification-card">
            <span className="settings-side-icon">🔔</span>
            <h2>Allow browser alerts</h2>
            <p>Let Commitly show a notification when it's time for a quest.</p>
            <div className={`permission-status permission-${notificationPermission}`}>
              {notificationPermission === "granted"
                ? "✓ Notifications allowed"
                : notificationPermission === "denied"
                  ? "Notifications blocked"
                  : notificationPermission === "unsupported"
                    ? "Not supported in this browser"
                    : "Permission not set"}
            </div>
            {notificationPermission !== "granted" && notificationPermission !== "unsupported" && (
              <button type="button" className="secondary wide" onClick={enableNotifications}>
                Enable browser notifications
              </button>
            )}
          </section>

          <div className="settings-tip-card">
            <span>💡</span>
            <div>
              <strong>Keep your quests close</strong>
              <p>Browser alarms work best when Commitly is open. Device settings may also affect notifications.</p>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}

/* ================= MAIN APP ================= */

function App() {
  const {
    user,
    setUser,
    loading
  } = useUser();
  const [theme, setTheme] = useState(() =>
    localStorage.getItem("commitly_theme") === "dark" ? "dark" : "light"
  );
  const [adventureMode, setAdventureMode] = useState(() =>
    localStorage.getItem("commitly_adventure_mode") !== "off"
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.adventure = adventureMode ? "on" : "off";
    localStorage.setItem("commitly_theme", theme);
    localStorage.setItem("commitly_adventure_mode", adventureMode ? "on" : "off");
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      "content",
      theme === "dark" ? "#101522" : "#f5f6ff"
    );
  }, [theme, adventureMode]);

  if (loading) {
    return (
      <div className="loading-screen">
        Commitly is loading...
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={
          <Auth
            mode="login"
            onAuth={setUser}
            theme={theme}
            setTheme={setTheme}
          />
        }
      />

      <Route
        path="/register"
        element={
          <Auth
            mode="register"
            onAuth={setUser}
            theme={theme}
            setTheme={setTheme}
          />
        }
      />

      <Route
        path="/forgot-password"
        element={
          <Auth
            mode="forgot"
            onAuth={setUser}
            theme={theme}
            setTheme={setTheme}
          />
        }
      />

      <Route
        path="/reset-password"
        element={<ResetPassword theme={theme} setTheme={setTheme} />}
      />

      {user ? (
        <Route
          path="*"
          element={
            <Layout
              user={user}
              setUser={setUser}
              theme={theme}
              setTheme={setTheme}
            >
              <Routes>
                <Route
                  path="/"
                  element={<Dashboard user={user} />}
                />

                <Route
                  path="/commitments"
                  element={<Commitments />}
                />

                <Route
                  path="/desk"
                  element={<StudentDesk key={user.id} user={user} />}
                />

                <Route
                  path="/learn"
                  element={<LearnLab user={user} />}
                />

                <Route
                  path="/conversation"
                  element={<ConversationPractice />}
                />

                <Route
                  path="/focus/:taskId"
                  element={<FocusSession />}
                />

                <Route
                  path="/progress"
                  element={<Progress />}
                />

                <Route
                  path="/history"
                  element={<HistoryPage />}
                />

                <Route
                  path="/profile"
                  element={
                    <Profile
                      user={user}
                      setUser={setUser}
                    />
                  }
                />

                <Route
                  path="/settings"
                  element={
                    <SettingsPage
                      user={user}
                      setUser={setUser}
                      theme={theme}
                      setTheme={setTheme}
                      adventureMode={adventureMode}
                      setAdventureMode={setAdventureMode}
                    />
                  }
                />

                <Route
                  path="*"
                  element={<NotFoundPage />}
                />
              </Routes>
            </Layout>
          }
        />
      ) : (
        <Route
          path="*"
          element={
            <Auth
              mode="login"
              onAuth={setUser}
              theme={theme}
              setTheme={setTheme}
            />
          }
        />
      )}
    </Routes>
  );
}

export default App;
