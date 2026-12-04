import assert from "node:assert/strict";
import test from "node:test";

import {
  DAILY_STUDY_SPARKS,
  getDailyStudySpark
} from "../src/dailyStudySparks.js";

test("daily study sparks provide a unique practical action and destination", () => {
  const ids = DAILY_STUDY_SPARKS.map((spark) => spark.id);

  assert.ok(DAILY_STUDY_SPARKS.length >= 7);
  assert.equal(new Set(ids).size, ids.length);
  for (const spark of DAILY_STUDY_SPARKS) {
    assert.ok(spark.title);
    assert.ok(spark.insight);
    assert.ok(spark.action);
    assert.ok(spark.route.startsWith("/"));
    assert.ok(spark.routeLabel);
  }
});

test("daily study spark is stable for a day and changes the next day", () => {
  const today = getDailyStudySpark("2026-12-04");
  const sameDay = getDailyStudySpark("2026-12-04");
  const tomorrow = getDailyStudySpark("2026-12-05");

  assert.equal(today.id, sameDay.id);
  assert.notEqual(today.id, tomorrow.id);
});
