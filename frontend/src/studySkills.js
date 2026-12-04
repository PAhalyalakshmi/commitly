const MILESTONES = [1, 5, 15, 30];
const RANKS = ["Starter", "Explorer", "Practitioner", "Scholar", "Master"];

export function getStudySkillProgress(completedCount) {
  const completed = Number.isFinite(completedCount)
    ? Math.max(0, Math.floor(completedCount))
    : 0;
  const nextMilestoneIndex = MILESTONES.findIndex(
    (milestone) => completed < milestone
  );

  if (nextMilestoneIndex === -1) {
    return {
      completed,
      rank: RANKS[RANKS.length - 1],
      level: RANKS.length - 1,
      progress: 100,
      nextMilestone: null,
      remaining: 0,
      mastered: true
    };
  }

  const previousMilestone = nextMilestoneIndex === 0
    ? 0
    : MILESTONES[nextMilestoneIndex - 1];
  const nextMilestone = MILESTONES[nextMilestoneIndex];
  const level = nextMilestoneIndex;

  return {
    completed,
    rank: RANKS[level],
    level,
    progress: Math.round(
      (completed - previousMilestone) /
      (nextMilestone - previousMilestone) * 100
    ),
    nextMilestone,
    remaining: nextMilestone - completed,
    mastered: false
  };
}
