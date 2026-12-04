import assert from "node:assert/strict";
import test from "node:test";

import { getStudySkillProgress } from "../src/studySkills.js";

test("subject ranks advance at the quest milestones", () => {
  assert.equal(getStudySkillProgress(0).rank, "Starter");
  assert.equal(getStudySkillProgress(1).rank, "Explorer");
  assert.equal(getStudySkillProgress(5).rank, "Practitioner");
  assert.equal(getStudySkillProgress(15).rank, "Scholar");
  assert.equal(getStudySkillProgress(30).rank, "Master");
});

test("rank progress is bounded and mastery has no remaining quests", () => {
  const halfway = getStudySkillProgress(3);
  const master = getStudySkillProgress(42);

  assert.equal(halfway.progress, 50);
  assert.equal(halfway.remaining, 2);
  assert.equal(master.progress, 100);
  assert.equal(master.remaining, 0);
  assert.equal(master.mastered, true);
});
