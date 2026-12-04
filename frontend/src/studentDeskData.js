export const STUDENT_DESK_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
];

export const LEARNING_SESSION_TYPES = [
  "Lecture",
  "Seminar / workshop",
  "Lab / studio",
  "Research block",
  "Project work",
  "Office hours",
  "Fieldwork / clinical",
  "Exam preparation",
  "Other"
];

export function getStudentDeskStorageKey(userId) {
  return `commitly_student_desk_${userId}`;
}

export function createEmptyStudentDesk() {
  return {
    sessions: [],
    notes: [],
    cards: []
  };
}

function isValidTime(value) {
  if (typeof value !== "string" || !/^\d{2}:\d{2}$/.test(value)) return false;
  const [hours, minutes] = value.split(":").map(Number);
  return hours >= 0 && hours < 24 && minutes >= 0 && minutes < 60;
}

export function normalizeStudentDesk(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return createEmptyStudentDesk();
  }

  const savedSessions = Array.isArray(value.sessions)
    ? value.sessions
    : Array.isArray(value.classes)
      ? value.classes
      : [];
  const sessions = savedSessions.slice(0, 100).filter((item) => {
    const title = typeof item?.title === "string" ? item.title : item?.subject;
    return (
      item &&
      typeof item.id === "string" &&
      STUDENT_DESK_DAYS.includes(item.day) &&
      typeof title === "string" &&
      title.trim() &&
      isValidTime(item.startTime) &&
      isValidTime(item.endTime) &&
      item.startTime < item.endTime
    );
  }).map((item) => ({
    id: item.id,
    day: item.day,
    title: (typeof item.title === "string" ? item.title : item.subject).trim().slice(0, 120),
    type: LEARNING_SESSION_TYPES.includes(item.type) ? item.type : "Other",
    course: typeof item.course === "string" ? item.course.trim().slice(0, 120) : "",
    startTime: item.startTime,
    endTime: item.endTime,
    location: typeof item.location === "string"
      ? item.location.trim().slice(0, 200)
      : typeof item.room === "string"
        ? item.room.trim().slice(0, 200)
        : "",
    goal: typeof item.goal === "string" ? item.goal.trim().slice(0, 500) : ""
  }));

  const notes = Array.isArray(value.notes)
    ? value.notes.slice(0, 200).filter((item) => (
      item &&
      typeof item.id === "string" &&
      typeof item.title === "string" &&
      item.title.trim() &&
      typeof item.body === "string"
    )).map((item) => ({
      id: item.id,
      subject: typeof item.subject === "string" ? item.subject.trim().slice(0, 80) : "",
      title: item.title.trim().slice(0, 120),
      body: item.body.slice(0, 10000),
      updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : ""
    }))
    : [];

  const cards = Array.isArray(value.cards)
    ? value.cards.slice(0, 500).filter((item) => (
      item &&
      typeof item.id === "string" &&
      typeof item.front === "string" &&
      item.front.trim() &&
      typeof item.back === "string" &&
      item.back.trim()
    )).map((item) => ({
      id: item.id,
      subject: typeof item.subject === "string" ? item.subject.trim().slice(0, 120) : "",
      front: item.front.trim().slice(0, 500),
      back: item.back.trim().slice(0, 5000),
      dueAt: Number.isFinite(Date.parse(item.dueAt))
        ? new Date(item.dueAt).toISOString()
        : "1970-01-01T00:00:00.000Z",
      intervalDays: Number.isFinite(item.intervalDays)
        ? Math.min(3650, Math.max(0, item.intervalDays))
        : 0,
      repetitions: Number.isInteger(item.repetitions)
        ? Math.min(100, Math.max(0, item.repetitions))
        : 0,
      reviewCount: Number.isInteger(item.reviewCount)
        ? Math.min(100000, Math.max(0, item.reviewCount))
        : 0,
      lastReviewedAt: Number.isFinite(Date.parse(item.lastReviewedAt))
        ? new Date(item.lastReviewedAt).toISOString()
        : ""
    }))
    : [];

  return { sessions, notes, cards };
}
