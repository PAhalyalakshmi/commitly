export const DAILY_STUDY_SPARKS = [
  {
    id: "recall-first",
    category: "MEMORY LAB",
    icon: "🧠",
    title: "Recall before you reread",
    insight: "Trying to remember an idea before checking your notes shows you what you truly know.",
    action: "Close one page of notes. Write three things you remember, then check one gap.",
    route: "/learn",
    routeLabel: "Try a Brain Quest"
  },
  {
    id: "space-your-review",
    category: "STUDY RHYTHM",
    icon: "🌱",
    title: "Give a lesson room to grow",
    insight: "Short reviews spread across several days are easier to revisit than one long cram session.",
    action: "Choose one topic to revisit tomorrow, then add a 10-minute review to your plan.",
    route: "/commitments",
    routeLabel: "Plan a review"
  },
  {
    id: "teach-it-back",
    category: "EXPLAIN IT",
    icon: "🗣️",
    title: "Be your own teacher",
    insight: "If you can explain an idea simply, you are more likely to notice which part needs another look.",
    action: "Explain one tricky idea in three sentences, without looking at your notes.",
    route: "/learn",
    routeLabel: "Explore a question"
  },
  {
    id: "mix-problems",
    category: "MATHS MOVE",
    icon: "🔀",
    title: "Mix the problem types",
    insight: "A mixed set helps you practise choosing the right method, not just repeating one method.",
    action: "Try three different problem types and write why each method fits.",
    route: "/learn",
    routeLabel: "Open the quest board"
  },
  {
    id: "word-in-context",
    category: "LANGUAGE BOOST",
    icon: "🔤",
    title: "Make a new word yours",
    insight: "A word is easier to remember when you connect it to a sentence from your own life.",
    action: "Pick one new word, learn its meaning, and use it in a sentence of your own.",
    route: "/conversation",
    routeLabel: "Practise a language"
  },
  {
    id: "mistake-map",
    category: "COMEBACK SKILL",
    icon: "🧭",
    title: "Turn one mistake into a map",
    insight: "A useful review records what went wrong and what clue will help you next time.",
    action: "Write: my mistake, the correct idea, and one clue I will watch for next time.",
    route: "/learn",
    routeLabel: "Review a question"
  },
  {
    id: "focus-finish-line",
    category: "FOCUS QUEST",
    icon: "🎯",
    title: "Give focus a finish line",
    insight: "A clear, small outcome makes it easier to start than a vague goal like “study more.”",
    action: "Name one visible result for your next study block, such as solving four questions.",
    route: "/commitments",
    routeLabel: "Set a study quest"
  },
  {
    id: "estimate-first",
    category: "NUMBER SENSE",
    icon: "🔢",
    title: "Estimate before calculating",
    insight: "A quick estimate gives you a useful check on whether your final answer makes sense.",
    action: "Before solving one maths problem, predict the rough size of the answer.",
    route: "/learn",
    routeLabel: "Try a number mission"
  },
  {
    id: "ask-a-question",
    category: "CURIOSITY TOOL",
    icon: "❓",
    title: "Turn a heading into a question",
    insight: "Questions give your reading a purpose and make it easier to check what you understood.",
    action: "Turn one textbook heading into a question, then answer it from memory.",
    route: "/learn",
    routeLabel: "Find a learning mission"
  },
  {
    id: "language-shadow",
    category: "LANGUAGE BOOST",
    icon: "🌍",
    title: "Practise a phrase out loud",
    insight: "Saying a phrase and using it in a reply gives you a small, realistic speaking practice.",
    action: "Learn one useful phrase and make up a short reply that uses it.",
    route: "/conversation",
    routeLabel: "Start language practice"
  },
  {
    id: "source-check",
    category: "SMART RESEARCH",
    icon: "🔎",
    title: "Check who is behind a fact",
    insight: "For changing topics, the date and source matter as much as the headline.",
    action: "When you read a current-affairs claim, find its date and check a second reliable source.",
    route: "/learn",
    routeLabel: "Explore General Knowledge"
  },
  {
    id: "small-reset",
    category: "RESET & RETURN",
    icon: "🌿",
    title: "Take a planned reset",
    insight: "A short planned pause can help you return to your next task with a clear starting point.",
    action: "After a study block, step away briefly and decide the first action for your return.",
    route: "/commitments",
    routeLabel: "Plan your next block"
  }
];

export function getDailyStudySpark(dayKey, sparks = DAILY_STUDY_SPARKS) {
  if (sparks.length === 0) return null;

  const timestamp = Date.parse(`${dayKey}T00:00:00Z`);
  const dayNumber = Number.isFinite(timestamp)
    ? Math.floor(timestamp / 86_400_000)
    : 0;
  const index = ((dayNumber % sparks.length) + sparks.length) % sparks.length;
  return sparks[index];
}
