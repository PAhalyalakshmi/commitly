import assert from "node:assert/strict";
import test from "node:test";

import {
  LEARNING_LEVELS,
  LEARNING_QUESTIONS,
  LEARNING_TOPICS
} from "../src/learningQuestions.js";
import {
  getCurrentDailyStreak,
  getDailyQuestQuestions,
  normalizeDailyProgress,
  recordDailyAnswer
} from "../src/learningProgress.js";

test("learning questions have unique ids and valid answer choices", () => {
  const ids = LEARNING_QUESTIONS.map((question) => question.id);

  assert.equal(new Set(ids).size, ids.length);
  for (const question of LEARNING_QUESTIONS) {
    assert.ok(LEARNING_LEVELS.includes(question.level));
    assert.ok(LEARNING_TOPICS.includes(question.topic));
    assert.equal(question.options.length, 4);
    assert.ok(question.answer >= 0 && question.answer < question.options.length);
    assert.ok(question.hint);
    assert.ok(question.explanation);
  }
});

test("question sets cover each learner level and government exam topics", () => {
  for (const level of LEARNING_LEVELS.slice(1)) {
    assert.ok(LEARNING_QUESTIONS.some((question) => question.level === level));
  }

  const governmentTopics = new Set(
    LEARNING_QUESTIONS
      .filter((question) => question.level === "Government Exams")
      .map((question) => question.topic)
  );
  assert.ok(governmentTopics.has("General Knowledge"));
  assert.ok(governmentTopics.has("Logical Reasoning"));
  assert.ok(governmentTopics.has("Quantitative Aptitude"));
  assert.ok(LEARNING_QUESTIONS.some(
    (question) =>
      question.level === "B.Tech / Graduate" &&
      question.topic === "Computer Science"
  ));
});

test("daily quest is repeatable for the day and mixes topics", () => {
  const firstRun = getDailyQuestQuestions("2026-12-04", LEARNING_QUESTIONS);
  const secondRun = getDailyQuestQuestions("2026-12-04", LEARNING_QUESTIONS);

  assert.equal(firstRun.length, 3);
  assert.deepEqual(
    firstRun.map((question) => question.id),
    secondRun.map((question) => question.id)
  );
  assert.equal(new Set(firstRun.map((question) => question.topic)).size, 3);
});

test("daily answers persist points and advance a streak only once per completed day", () => {
  const today = "2026-12-04";
  const todayQuestions = getDailyQuestQuestions(today, LEARNING_QUESTIONS);
  let progress = normalizeDailyProgress(null, today, todayQuestions);

  for (const question of todayQuestions) {
    progress = recordDailyAnswer(
      progress,
      question,
      question.answer,
      todayQuestions
    );
  }

  assert.equal(progress.sparkPoints, 30);
  assert.equal(progress.streak, 1);
  assert.equal(progress.bestStreak, 1);
  assert.equal(progress.lastCompletedDay, today);
  assert.equal(getCurrentDailyStreak(progress, "2026-12-05"), 1);

  const repeatedAnswer = recordDailyAnswer(
    progress,
    todayQuestions[2],
    todayQuestions[2].answer,
    todayQuestions
  );
  assert.equal(repeatedAnswer.sparkPoints, 30);
  assert.equal(repeatedAnswer.streak, 1);

  const tomorrow = "2026-12-05";
  const tomorrowQuestions = getDailyQuestQuestions(tomorrow, LEARNING_QUESTIONS);
  progress = normalizeDailyProgress(progress, tomorrow, tomorrowQuestions);
  assert.deepEqual(progress.answers, {});

  for (const question of tomorrowQuestions) {
    progress = recordDailyAnswer(
      progress,
      question,
      question.answer,
      tomorrowQuestions
    );
  }

  assert.equal(progress.sparkPoints, 60);
  assert.equal(progress.streak, 2);
  assert.equal(progress.bestStreak, 2);
});
