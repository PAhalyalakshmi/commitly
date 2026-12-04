export const MAX_ALARM_SNOOZES = 1;
export const ALARM_SNOOZE_DURATION_MS = 5 * 60 * 1000;

export function nextAlarmSnoozeState(storedCount, activeCount, now) {
  const savedCount = Number.isInteger(storedCount) && storedCount >= 0
    ? storedCount
    : 0;
  const currentCount = Number.isInteger(activeCount) && activeCount >= 0
    ? activeCount
    : 0;
  const count = Math.max(savedCount, currentCount);

  if (count >= MAX_ALARM_SNOOZES) return null;

  return {
    count: count + 1,
    until: now + ALARM_SNOOZE_DURATION_MS
  };
}
