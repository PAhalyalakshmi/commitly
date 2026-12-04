import assert from "node:assert/strict";
import test from "node:test";

import {
  addCalendarDays,
  formatCalendarDay,
  formatDateTimeInput,
  parseDateTimeInput
} from "../src/dateTime.js";

test("formats date and datetime in the selected timezone", () => {
  const instant = new Date("2025-01-02T00:30:00.000Z");
  assert.equal(formatCalendarDay(instant, "America/New_York"), "2025-01-01");
  assert.equal(formatDateTimeInput(instant, "America/New_York"), "2025-01-01T19:30");
});

test("converts a local datetime input to its correct UTC instant", () => {
  const instant = parseDateTimeInput("2025-01-02T09:30", "America/New_York");
  assert.equal(instant.toISOString(), "2025-01-02T14:30:00.000Z");
});

test("respects daylight-saving offsets when converting local times", () => {
  const before = parseDateTimeInput("2025-03-09T01:30", "America/New_York");
  const after = parseDateTimeInput("2025-03-09T03:30", "America/New_York");
  assert.equal(before.toISOString(), "2025-03-09T06:30:00.000Z");
  assert.equal(after.toISOString(), "2025-03-09T07:30:00.000Z");
});

test("adds calendar days without depending on the machine timezone", () => {
  assert.equal(addCalendarDays("2025-03-09", 1), "2025-03-10");
  assert.equal(addCalendarDays("2025-01-01", -1), "2024-12-31");
});
