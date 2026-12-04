const DAY_MS = 24 * 60 * 60 * 1000;
const AGAIN_DELAY_MS = 10 * 60 * 1000;

export const STUDY_CARD_RATINGS = ["again", "good", "easy"];

function nowMilliseconds(now) {
  const timestamp = now instanceof Date ? now.getTime() : Number(now);
  if (!Number.isFinite(timestamp)) {
    throw new RangeError("Review time must be a valid date or timestamp.");
  }
  return timestamp;
}

export function getStudyCardInterval(card, rating) {
  if (!STUDY_CARD_RATINGS.includes(rating)) {
    throw new RangeError("Choose Again, Got it, or Easy to schedule a review.");
  }
  if (rating === "again") return AGAIN_DELAY_MS;

  const repetitions = Number.isInteger(card.repetitions)
    ? Math.max(0, card.repetitions)
    : 0;
  const intervalDays = Number.isFinite(card.intervalDays)
    ? Math.max(0, card.intervalDays)
    : 0;

  if (rating === "good") {
    return [1, 3, 7][repetitions] * DAY_MS ||
      Math.max(14, Math.round(intervalDays * 2)) * DAY_MS;
  }

  return [3, 7, 14][repetitions] * DAY_MS ||
    Math.max(30, Math.round(intervalDays * 2.5)) * DAY_MS;
}

export function scheduleStudyCardReview(card, rating, now = Date.now()) {
  const reviewedAt = nowMilliseconds(now);
  const intervalMs = getStudyCardInterval(card, rating);
  const passed = rating !== "again";
  const intervalDays = passed ? intervalMs / DAY_MS : 0;

  return {
    ...card,
    intervalDays,
    repetitions: passed ? (Number.isInteger(card.repetitions) ? card.repetitions : 0) + 1 : 0,
    reviewCount: (Number.isInteger(card.reviewCount) ? card.reviewCount : 0) + 1,
    lastReviewedAt: new Date(reviewedAt).toISOString(),
    dueAt: new Date(reviewedAt + intervalMs).toISOString()
  };
}

export function getDueStudyCards(cards, now = Date.now()) {
  const timestamp = nowMilliseconds(now);
  return [...cards]
    .filter((card) => Date.parse(card.dueAt) <= timestamp)
    .sort((first, second) => (
      Date.parse(first.dueAt) - Date.parse(second.dueAt) ||
      first.front.localeCompare(second.front)
    ));
}
