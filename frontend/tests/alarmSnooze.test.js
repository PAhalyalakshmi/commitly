import assert from "node:assert/strict";
import test from "node:test";

import {
  ALARM_SNOOZE_DURATION_MS,
  nextAlarmSnoozeState
} from "../src/alarmSnooze.js";

test("allows one five-minute snooze for an alarm", () => {
  const now = 1000;

  assert.deepEqual(nextAlarmSnoozeState(0, 0, now), {
    count: 1,
    until: now + ALARM_SNOOZE_DURATION_MS
  });
});

test("blocks another snooze even when the active alarm state is stale", () => {
  assert.equal(nextAlarmSnoozeState(1, 0, 1000), null);
});

test("blocks additional snoozes from legacy alarm state", () => {
  assert.equal(nextAlarmSnoozeState(4, 4, 1000), null);
});
