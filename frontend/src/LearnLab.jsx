import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, BookOpen, Lightbulb, MessageCircle, RotateCcw, Sparkles } from "lucide-react";

import { LEARNING_QUESTIONS } from "./learningQuestions";
import {
  getCurrentDailyStreak,
  getDailyQuestQuestions,
  normalizeDailyProgress,
  recordDailyAnswer
} from "./learningProgress";
import StudyTutor from "./StudyTutor";

const QUEST_STATIONS = [
  {
    topic: "Daily Brain Quest",
    icon: "🌟",
    name: "Daily Brain Quest",
    description: "Three fresh questions. Keep your streak alive."
  },
  {
    topic: "All topics",
    icon: "🎲",
    name: "Mystery Mix",
    description: "A surprise from every corner."
  },
  {
    topic: "Logical Reasoning",
    icon: "🧩",
    name: "Pattern Portal",
    description: "Spot clues and crack the pattern."
  },
  {
    topic: "Quantitative Aptitude",
    icon: "🔢",
    name: "Number Ninja",
    description: "Turn numbers into your superpower."
  },
  {
    topic: "General Knowledge",
    icon: "🌏",
    name: "Curiosity Globe",
    description: "Collect facts about our world."
  },
  {
    topic: "Science",
    icon: "🧪",
    name: "Wonder Works",
    description: "Find the science in everyday life."
  },
  {
    topic: "English",
    icon: "🔤",
    name: "Word Wizard",
    description: "Play with words and meaning."
  },
  {
    topic: "Computer Science",
    icon: "💻",
    name: "Code Cave",
    description: "Explore how digital things work."
  },
  {
    topic: "Study Skills",
    icon: "🧠",
    name: "Memory Garden",
    description: "Grow smarter ways to learn."
  }
];

function getLocalDayKey(timezone) {
  const dateParts = new Intl.DateTimeFormat("en-CA", {
    ...(timezone ? { timeZone: timezone } : {}),
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());
  const parts = Object.fromEntries(dateParts.map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function readDailyProgress(storageKey, timezone) {
  const dayKey = getLocalDayKey(timezone);
  const savedProgress = localStorage.getItem(storageKey);
  const dailyQuestions = getDailyQuestQuestions(dayKey, LEARNING_QUESTIONS);
  return normalizeDailyProgress(
    savedProgress ? JSON.parse(savedProgress) : null,
    dayKey,
    dailyQuestions
  );
}

export default function LearnLab({ user }) {
  const storageKey = `commitly_learn_lab_${user.id}`;
  const [dailyProgress, setDailyProgress] = useState(
    () => readDailyProgress(storageKey, user.timezone)
  );
  const [today, setToday] = useState(dailyProgress.dayKey);
  const dailyQuestions = useMemo(
    () => getDailyQuestQuestions(today, LEARNING_QUESTIONS),
    [today]
  );
  const [topic, setTopic] = useState("Daily Brain Quest");
  const [questionIndex, setQuestionIndex] = useState(() => {
    const firstUnanswered = dailyQuestions.findIndex(
      (question) => dailyProgress.answers[question.id] === undefined
    );
    return firstUnanswered < 0 ? 0 : firstUnanswered;
  });
  const [answers, setAnswers] = useState({});
  const [confidenceByQuestion, setConfidenceByQuestion] = useState({});
  const [reflections, setReflections] = useState({});
  const [reflectionDraft, setReflectionDraft] = useState("");
  const [showHint, setShowHint] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const timer = window.setInterval(() => {
      const currentDay = getLocalDayKey(user.timezone);
      setToday((previousDay) => currentDay === previousDay ? previousDay : currentDay);
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [user.timezone]);

  useEffect(() => {
    if (dailyProgress.dayKey === today) return;
    setDailyProgress((current) => normalizeDailyProgress(
      current,
      today,
      dailyQuestions
    ));
    setAnswers({});
    setConfidenceByQuestion({});
    setReflections({});
    setReflectionDraft("");
    setQuestionIndex(0);
    setShowHint(false);
  }, [dailyProgress.dayKey, dailyQuestions, today]);

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(dailyProgress));
  }, [dailyProgress, storageKey]);

  const questions = useMemo(
    () => topic === "Daily Brain Quest"
      ? dailyQuestions
      : LEARNING_QUESTIONS.filter(
        (question) => topic === "All topics" || question.topic === topic
      ),
    [dailyQuestions, topic]
  );
  const question = questions[questionIndex % questions.length];
  const dailyQuestionIds = new Set(dailyQuestions.map((item) => item.id));
  const savedDailyAnswer = dailyQuestionIds.has(question.id)
    ? dailyProgress.answers[question.id]
    : undefined;
  const selectedAnswer = topic === "Daily Brain Quest"
    ? dailyProgress.answers[question.id]
    : answers[question.id] ?? savedDailyAnswer;
  const confidence = confidenceByQuestion[question.id];
  const savedReflection = reflections[question.id];
  const hasAnswered = selectedAnswer !== undefined;
  const allAnswers = { ...answers, ...dailyProgress.answers };
  const answeredQuestions = LEARNING_QUESTIONS.filter(
    (item) => allAnswers[item.id] !== undefined
  );
  const topicAnswered = questions.filter(
    (item) => (
      topic === "Daily Brain Quest"
        ? dailyProgress.answers[item.id] !== undefined
        : allAnswers[item.id] !== undefined
    )
  ).length;
  const activeStation = QUEST_STATIONS.find((station) => station.topic === topic);
  const topicProgress = Math.round((topicAnswered / questions.length) * 100);
  const dailyQuestComplete = dailyQuestions.every(
    (item) => dailyProgress.answers[item.id] !== undefined
  );
  const dailyStreak = getCurrentDailyStreak(dailyProgress, today);

  function chooseTopic(nextTopic) {
    const nextQuestions = nextTopic === "Daily Brain Quest"
      ? dailyQuestions
      : LEARNING_QUESTIONS.filter(
        (item) => nextTopic === "All topics" || item.topic === nextTopic
      );
    const firstUnanswered = nextQuestions.findIndex((item) => (
      nextTopic === "Daily Brain Quest"
        ? dailyProgress.answers[item.id] === undefined
        : answers[item.id] === undefined && dailyProgress.answers[item.id] === undefined
    ));

    setTopic(nextTopic);
    setQuestionIndex(firstUnanswered < 0 ? 0 : firstUnanswered);
    setReflectionDraft("");
    setShowHint(false);
  }

  function startMysteryQuest() {
    const remainingQuestions = LEARNING_QUESTIONS.filter(
      (question) => (
        answers[question.id] === undefined &&
        dailyProgress.answers[question.id] === undefined
      )
    );
    const questionPool = remainingQuestions.length
      ? remainingQuestions
      : LEARNING_QUESTIONS;
    const mysteryQuestion = questionPool[
      Math.floor(Math.random() * questionPool.length)
    ];

    setTopic("All topics");
    setQuestionIndex(
      LEARNING_QUESTIONS.findIndex((question) => question.id === mysteryQuestion.id)
    );
    setReflectionDraft("");
    setShowHint(false);
  }

  function chooseAnswer(answerIndex) {
    if (hasAnswered) return;
    setAnswers((current) => {
      if (current[question.id] !== undefined) return current;
      return {
        ...current,
        [question.id]: answerIndex
      };
    });
    if (dailyQuestionIds.has(question.id)) {
      setDailyProgress((current) => recordDailyAnswer(
        current,
        question,
        answerIndex,
        dailyQuestions
      ));
    }
  }

  function chooseConfidence(value) {
    setConfidenceByQuestion((current) => ({
      ...current,
      [question.id]: value
    }));
  }

  function saveTeachBack() {
    const reflection = reflectionDraft.trim();
    if (!reflection) return;
    setReflections((current) => ({
      ...current,
      [question.id]: reflection
    }));
  }

  function nextQuestion() {
    if (topic === "Daily Brain Quest" && dailyQuestComplete) return;
    const nextUnanswered = questions.findIndex((item, index) => (
      index > questionIndex &&
      (
        topic === "Daily Brain Quest"
          ? dailyProgress.answers[item.id] === undefined
          : answers[item.id] === undefined && dailyProgress.answers[item.id] === undefined
      )
    ));
    const firstUnanswered = questions.findIndex((item) => (
      topic === "Daily Brain Quest"
        ? dailyProgress.answers[item.id] === undefined
        : answers[item.id] === undefined && dailyProgress.answers[item.id] === undefined
    ));
    const nextIndex = nextUnanswered >= 0
      ? nextUnanswered
      : firstUnanswered >= 0
        ? firstUnanswered
        : (questionIndex + 1) % questions.length;
    setQuestionIndex(nextIndex);
    setReflectionDraft(reflections[questions[nextIndex].id] || "");
    setShowHint(false);
  }

  function resetSession() {
    setAnswers({});
    setConfidenceByQuestion({});
    setReflections({});
    setReflectionDraft("");
    const firstDailyQuestion = dailyQuestions.findIndex(
      (item) => dailyProgress.answers[item.id] === undefined
    );
    setQuestionIndex(
      topic === "Daily Brain Quest" && firstDailyQuestion >= 0
        ? firstDailyQuestion
        : 0
    );
    setShowHint(false);
  }

  const feedbackHeadline = selectedAnswer === question.answer
    ? confidence === 0
      ? "You got it—even a guess is a great start!"
      : "Nice reasoning—you got it! ✨"
    : confidence === 2
      ? "Good try. Spotting a gap is real progress."
      : "Not quite—and that's okay. Let's learn it together.";

  return (
    <div className="learn-lab-page">
      <header className="page-title">
        <div>
          <h1>Learn Lab: Curiosity Arcade</h1>
          <p>Pick a mission, solve a mini-mystery, and leave with a new idea.</p>
        </div>
        <BookOpen size={24} aria-hidden="true" />
      </header>

      <section className="learn-lab-hero">
        <div className="learn-lab-hero-copy">
          <span className="progress-eyebrow">YOUR CURIOSITY RUN</span>
          <h2>Every question opens a new door.</h2>
          <p>Explore what you love or hit Mystery Mix for a surprise. Collect sparks for correct answers, use clues when you need them, and learn without grades or a timer.</p>
          <small className="learn-content-note">General Knowledge missions use static facts, not current affairs.</small>
        </div>
        <div className="learn-lab-score" aria-live="polite">
          <Sparkles size={20} aria-hidden="true" />
          <strong>{dailyProgress.sparkPoints}<span> SP</span></strong>
          <small>Brain Sparks · 🔥 {dailyStreak}-day streak</small>
        </div>
      </section>

      <section className="learn-mission-board" aria-labelledby="learn-mission-heading">
        <div className="learn-mission-heading">
          <div>
            <span className="progress-eyebrow">PICK YOUR NEXT ADVENTURE</span>
            <h2 id="learn-mission-heading">Where will curiosity take you?</h2>
          </div>
          <button type="button" className="secondary small" onClick={startMysteryQuest}>
            Surprise me <Sparkles size={14} />
          </button>
        </div>
        <div className="learn-mission-grid">
          {QUEST_STATIONS.map((station) => {
            const stationQuestions = station.topic === "Daily Brain Quest"
              ? dailyQuestions
              : LEARNING_QUESTIONS.filter(
                (item) => station.topic === "All topics" || item.topic === station.topic
              );
            const stationAnswers = station.topic === "Daily Brain Quest"
              ? dailyProgress.answers
              : allAnswers;
            const stationAnswered = stationQuestions.filter(
              (item) => stationAnswers[item.id] !== undefined
            ).length;

            return (
              <button
                type="button"
                key={station.topic}
                className={`learn-mission-card${topic === station.topic ? " active" : ""}`}
                aria-pressed={topic === station.topic}
                onClick={() => chooseTopic(station.topic)}
              >
                <span className="learn-mission-icon" aria-hidden="true">{station.icon}</span>
                <span className="learn-mission-copy">
                  <strong>{station.name}</strong>
                  <small>{station.description}</small>
                </span>
                <span className="learn-mission-count">{stationAnswered}/{stationQuestions.length}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="learn-lab-layout">
        <section className="learn-quiz-card" aria-labelledby="learn-question">
          {topic === "Daily Brain Quest" && dailyQuestComplete && (
            <div className="learn-daily-complete" role="status">
              <span>🎉 Today&apos;s Brain Quest is complete!</span>
              <small>
                You&apos;ve earned today&apos;s sparks. Current streak: {dailyStreak} day{dailyStreak === 1 ? "" : "s"}.
              </small>
            </div>
          )}
          <div className="learn-quest-progress">
            <div className="learn-quest-progress-copy">
              <span>{activeStation?.name || "Your quest"}</span>
              <span>{topicAnswered} of {questions.length} explored</span>
            </div>
            <div
              className="learn-quest-progress-track"
              role="progressbar"
              aria-label="Quest progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={topicProgress}
            >
              <span style={{ width: `${topicProgress}%` }} />
            </div>
          </div>
          <div className="learn-quiz-topline">
            <span className="learn-topic-label">{question.topic} mission</span>
            <span>Mystery {questionIndex + 1} of {questions.length}</span>
          </div>

          <h2 id="learn-question">{question.question}</h2>

          <div className="learn-hint">
            <button
              type="button"
              className="learn-hint-button"
              aria-expanded={showHint}
              onClick={() => setShowHint((visible) => !visible)}
            >
              <Lightbulb size={17} />
              {showHint ? "Hide hint" : "Need a hint?"}
            </button>
            {showHint && <p>{question.hint}</p>}
          </div>

          {!hasAnswered && (
            <div className="learn-confidence">
              <span>How sure do you feel?</span>
              <div role="group" aria-label="Rate your confidence before answering">
                {["Guessing", "Fairly sure", "Very sure"].map((label, index) => (
                  <button
                    type="button"
                    key={label}
                    className={confidence === index ? "active" : ""}
                    aria-pressed={confidence === index}
                    onClick={() => chooseConfidence(index)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="learn-answer-list" role="group" aria-label="Answer choices">
            {question.options.map((option, index) => {
              const isCorrect = index === question.answer;
              const isSelected = selectedAnswer === index;
              const resultClass = hasAnswered
                ? isCorrect
                  ? " correct"
                  : isSelected
                    ? " incorrect"
                    : ""
                : "";

              return (
                <button
                  type="button"
                  key={option}
                  className={`learn-answer${resultClass}`}
                  aria-pressed={isSelected}
                  disabled={hasAnswered}
                  onClick={() => chooseAnswer(index)}
                >
                  <span className="learn-answer-marker">{String.fromCharCode(65 + index)}</span>
                  <span>{option}</span>
                  {hasAnswered && isCorrect && <span className="learn-answer-check">✓</span>}
                </button>
              );
            })}
          </div>

          {hasAnswered && (
            <div className={`learn-feedback ${selectedAnswer === question.answer ? "correct" : "try-again"}`} role="status">
              <strong>{feedbackHeadline}</strong>
              {selectedAnswer !== question.answer && (
                <p className="learn-correct-answer">Answer: {question.options[question.answer]}</p>
              )}
              {confidence !== undefined && (
                <small className="learn-confidence-result">
                  Before answering, you felt {["unsure", "fairly sure", "very sure"][confidence]}.
                </small>
              )}
              <p>{question.explanation}</p>
            </div>
          )}

          {hasAnswered && (
            <div className="learn-teachback">
              <label htmlFor="learn-teachback">Teach it back in your own words</label>
              <p>Explaining an idea helps it stick. Keep it short—one sentence is enough.</p>
              {savedReflection ? (
                <div className="learn-teachback-saved" role="status">
                  <span>Saved for this session ✓</span>
                  <p>{savedReflection}</p>
                </div>
              ) : (
                <>
                  <textarea
                    id="learn-teachback"
                    maxLength={300}
                    value={reflectionDraft}
                    onChange={(event) => setReflectionDraft(event.target.value)}
                    placeholder="I learned that..."
                  />
                  <button
                    type="button"
                    className="secondary small"
                    disabled={!reflectionDraft.trim()}
                    onClick={saveTeachBack}
                  >
                    Save my teach-back
                  </button>
                </>
              )}
            </div>
          )}

          <div className="learn-quiz-footer">
            <span>{topicAnswered} of {questions.length} missions explored</span>
            <button
              type="button"
              className="secondary small"
              onClick={nextQuestion}
              disabled={topic === "Daily Brain Quest" && dailyQuestComplete}
            >
              {topic === "Daily Brain Quest" && dailyQuestComplete ? "Done for today" : "Next quest"}
              <ArrowRight size={15} />
            </button>
          </div>
        </section>

        <aside className="learn-coach-card">
          <div className="learn-coach-icon" aria-hidden="true">🦊</div>
          <span className="progress-eyebrow">YOUR QUEST GUIDE</span>
          <h2>Curiosity beats getting it perfect.</h2>
          <ol>
            <li><strong>Spot a clue.</strong> Ask for a hint or trust your first thought.</li>
            <li><strong>Make a move.</strong> Choose an answer and discover why it works.</li>
            <li><strong>Keep the treasure.</strong> Explain the idea in your own words.</li>
          </ol>
          <p className="learn-coach-note">Your answers and reflections stay in this session. Every try counts; there are no grades or penalties.</p>
          <button type="button" className="primary wide" onClick={() => navigate("/commitments")}>
            Plan a study quest <ArrowRight size={16} />
          </button>
          <button type="button" className="secondary wide" onClick={() => navigate("/conversation")}>
            Practise a language <MessageCircle size={16} />
          </button>
          <button type="button" className="learn-reset-button" onClick={resetSession}>
            <RotateCcw size={14} /> Reset this session
          </button>
        </aside>
      </div>

      <StudyTutor />
    </div>
  );
}
