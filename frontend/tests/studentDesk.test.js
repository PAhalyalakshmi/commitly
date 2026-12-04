import assert from "node:assert/strict";
import test from "node:test";

import {
  createEmptyStudentDesk,
  getStudentDeskStorageKey,
  LEARNING_SESSION_TYPES,
  normalizeStudentDesk
} from "../src/studentDeskData.js";

test("student desk storage is account-specific and empty by default", () => {
  assert.equal(getStudentDeskStorageKey("student-1"), "commitly_student_desk_student-1");
  assert.notEqual(getStudentDeskStorageKey("student-1"), getStudentDeskStorageKey("student-2"));
  assert.deepEqual(createEmptyStudentDesk(), { sessions: [], notes: [], cards: [] });
});

test("student desk upgrades saved class entries into flexible learning sessions", () => {
  const normalized = normalizeStudentDesk({
    classes: [
      { id: "valid", day: "Monday", subject: "Math", startTime: "09:00", endTime: "10:00" },
      { id: "bad-time", day: "Monday", subject: "Science", startTime: "25:00", endTime: "26:00" },
      { id: "research", day: "Tuesday", title: "Thesis meeting", type: "Research block", course: "MSc Computing", startTime: "11:00", endTime: "12:00", location: "Online", goal: "Review chapter draft" },
      { id: "bad-day", day: "Funday", subject: "English", startTime: "09:00", endTime: "10:00" }
    ],
    notes: [
      { id: "note", subject: " Biology ", title: " Cells ", body: "Cell notes", updatedAt: "2026-12-04" },
      { id: "empty", title: " ", body: "Discard this" }
    ]
  });

  assert.deepEqual(normalized.sessions, [
    { id: "valid", day: "Monday", title: "Math", type: "Other", course: "", startTime: "09:00", endTime: "10:00", location: "", goal: "" },
    { id: "research", day: "Tuesday", title: "Thesis meeting", type: "Research block", course: "MSc Computing", startTime: "11:00", endTime: "12:00", location: "Online", goal: "Review chapter draft" }
  ]);
  assert.equal(LEARNING_SESSION_TYPES.includes("Research block"), true);
  assert.deepEqual(normalized.notes, [
    { id: "note", subject: "Biology", title: "Cells", body: "Cell notes", updatedAt: "2026-12-04" }
  ]);
});

