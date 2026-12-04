import assert from "node:assert/strict";
import test from "node:test";

import {
  getDueStudyCards,
  getStudyCardInterval,
  scheduleStudyCardReview
} from "../src/studyCards.js";
import {
  createEmptyStudentDesk,
  normalizeStudentDesk
} from "../src/studentDeskData.js";

const now = Date.parse("2026-12-04T10:00:00.000Z");
const card = {
  id: "card-1",
  front: "What is spaced practice?",
  back: "Reviewing information over time.",
  intervalDays: 0,
  repetitions: 0,
  reviewCount: 0,
  dueAt: "2026-12-04T09:00:00.000Z"
};

test("new study desks include an empty recall-card collection", () => {
  assert.deepEqual(createEmptyStudentDesk(), {
    sessions: [],
    notes: [],
    cards: []
  });
});

test("review ratings schedule increasingly spaced and retry intervals", () => {
  assert.equal(getStudyCardInterval(card, "again"), 10 * 60 * 1000);
  assert.equal(getStudyCardInterval(card, "good"), 24 * 60 * 60 * 1000);
  assert.equal(getStudyCardInterval(card, "easy"), 3 * 24 * 60 * 60 * 1000);

  const passed = scheduleStudyCardReview(card, "good", now);
  assert.equal(passed.repetitions, 1);
  assert.equal(passed.reviewCount, 1);
  assert.equal(passed.dueAt, "2026-12-05T10:00:00.000Z");

  const retry = scheduleStudyCardReview(passed, "again", now);
  assert.equal(retry.repetitions, 0);
  assert.equal(retry.reviewCount, 2);
  assert.equal(retry.dueAt, "2026-12-04T10:10:00.000Z");
});

test("due-card queue excludes future reviews and sorts earliest first", () => {
  const later = { ...card, id: "later", dueAt: "2026-12-04T12:00:00.000Z" };
  const earlier = { ...card, dueAt: "2026-12-04T08:00:00.000Z" };

  assert.deepEqual(
    getDueStudyCards([later, earlier], now).map((item) => item.id),
    ["card-1"]
  );
  assert.deepEqual(
    getDueStudyCards([later, earlier], Date.parse("2026-12-04T13:00:00.000Z"))
      .map((item) => item.id),
    ["card-1", "later"]
  );
});

test("saved recall cards normalize safely and preserve multilingual content", () => {
  const desk = normalizeStudentDesk({
    cards: [
      { id: "valid", subject: "తెలుగు", front: "సమయం", back: "Time", dueAt: "2026-12-04T10:00:00Z" },
      { id: "empty", front: "   ", back: "No prompt" }
    ]
  });

  assert.equal(desk.cards.length, 1);
  assert.equal(desk.cards[0].subject, "తెలుగు");
  assert.equal(desk.cards[0].front, "సమయం");
  assert.equal(desk.cards[0].repetitions, 0);
});
