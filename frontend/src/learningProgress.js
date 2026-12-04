export const DAILY_QUEST_SIZE = 3;

export function getDailyQuestQuestions(dayKey, questions) {
  if (questions.length === 0) return [];

  const seed = [...dayKey].reduce(
    (total, character) => total + character.charCodeAt(0),
    0
  ) % questions.length;
  const selected = [];
  const selectedTopics = new Set();

  for (let offset = 0; offset < questions.length && selected.length < DAILY_QUEST_SIZE; offset += 1) {
    const question = questions[(seed + offset) % questions.length];
    if (!selectedTopics.has(question.topic)) {
      selected.push(question);
      selectedTopics.add(question.topic);
    }
  }

  for (let offset = 0; offset < questions.length && selected.length < DAILY_QUEST_SIZE; offset += 1) {
    const question = questions[(seed + offset) % questions.length];
    if (!selected.some((selectedQuestion) => selectedQuestion.id === question.id)) {
      selected.push(question);
    }
  }

  return selected;
}

export function normalizeDailyProgress(savedProgress, dayKey, dailyQuestions) {
  const saved = savedProgress && typeof savedProgress === "object"
    ? savedProgress
    : {};
  const savedAnswers = saved.dayKey === dayKey &&
    saved.answers &&
    typeof saved.answers === "object" &&
    !Array.isArray(saved.answers)
    ? saved.answers
    : {};
  const answers = Object.fromEntries(
    dailyQuestions
      .filter((question) => (
        Number.isInteger(savedAnswers[question.id]) &&
        savedAnswers[question.id] >= 0 &&
        savedAnswers[question.id] < question.options.length
      ))
      .map((question) => [question.id, savedAnswers[question.id]])
  );
  const streak = Number.isInteger(saved.streak) && saved.streak > 0
    ? saved.streak
    : 0;

  return {
    dayKey,
    answers,
    streak,
    bestStreak: Number.isInteger(saved.bestStreak) && saved.bestStreak > 0
      ? Math.max(saved.bestStreak, streak)
      : streak,
    lastCompletedDay: typeof saved.lastCompletedDay === "string"
      ? saved.lastCompletedDay
      : "",
    sparkPoints: Number.isInteger(saved.sparkPoints) && saved.sparkPoints > 0
      ? saved.sparkPoints
      : 0
  };
}

function previousDay(dayKey) {
  const date = new Date(`${dayKey}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

export function getCurrentDailyStreak(progress, today) {
  return progress.lastCompletedDay === today ||
    progress.lastCompletedDay === previousDay(today)
    ? progress.streak
    : 0;
}

export function recordDailyAnswer(progress, question, answerIndex, dailyQuestions) {
  if (
    progress.answers[question.id] !== undefined ||
    !Number.isInteger(answerIndex) ||
    answerIndex < 0 ||
    answerIndex >= question.options.length
  ) {
    return progress;
  }

  const answers = {
    ...progress.answers,
    [question.id]: answerIndex
  };
  const sparkPoints = progress.sparkPoints + (answerIndex === question.answer ? 10 : 0);
  const complete = dailyQuestions.every(
    (dailyQuestion) => answers[dailyQuestion.id] !== undefined
  );
  const firstCompletionToday = complete && progress.lastCompletedDay !== progress.dayKey;
  const streak = firstCompletionToday
    ? progress.lastCompletedDay === previousDay(progress.dayKey)
      ? progress.streak + 1
      : 1
    : progress.streak;

  return {
    ...progress,
    answers,
    sparkPoints,
    streak,
    bestStreak: Math.max(progress.bestStreak, streak),
    lastCompletedDay: firstCompletionToday
      ? progress.dayKey
      : progress.lastCompletedDay
  };
}
