import { useState } from "react";
import { BrainCircuit, RotateCcw, Send, Sparkles } from "lucide-react";

import api from "./api";

const SUBJECTS = [
  "General studies",
  "Mathematics",
  "Science",
  "English",
  "Computer science",
  "Logical reasoning",
  "Quantitative aptitude"
];

const LEVELS = ["Beginner", "Intermediate", "Advanced", "Expert"];
const STARTER_QUESTIONS = [
  "Explain this idea with a simple example.",
  "Help me understand where my reasoning went wrong.",
  "Give me a small practice question on this topic."
];

function getErrorMessage(error) {
  const detail = error?.response?.data?.detail;
  return typeof detail === "string"
    ? detail
    : "The AI tutor could not respond. Check your connection and try again.";
}

export default function StudyTutor() {
  const [subject, setSubject] = useState(SUBJECTS[0]);
  const [learnerLevel, setLearnerLevel] = useState(LEVELS[0]);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function askTutor(event) {
    event.preventDefault();
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion || loading) return;

    setLoading(true);
    setError("");
    setAnswer("");
    try {
      const result = await api.post("/learn/tutor", {
        subject,
        learner_level: learnerLevel,
        question: trimmedQuestion
      });
      setAnswer(result.data.reply);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  function resetTutor() {
    setQuestion("");
    setAnswer("");
    setError("");
  }

  return (
    <section className="study-tutor" aria-labelledby="study-tutor-title">
      <header className="study-tutor-header">
        <div className="study-tutor-icon" aria-hidden="true"><BrainCircuit size={22} /></div>
        <div>
          <span className="progress-eyebrow">YOUR ON-DEMAND STUDY GUIDE</span>
          <h2 id="study-tutor-title">Ask the AI Study Tutor</h2>
          <p>Get a clear explanation, a worked example, and a quick question to check your understanding.</p>
        </div>
        <span className="study-tutor-badge"><Sparkles size={13} /> AI powered</span>
      </header>

      <form className="study-tutor-form" onSubmit={askTutor}>
        <div className="study-tutor-settings">
          <label>
            Subject
            <select value={subject} onChange={(event) => setSubject(event.target.value)}>
              {SUBJECTS.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>
            Learning level
            <select value={learnerLevel} onChange={(event) => setLearnerLevel(event.target.value)}>
              {LEVELS.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
        </div>

        <label className="study-tutor-question">
          What would you like help understanding?
          <textarea
            required
            minLength={3}
            maxLength={1200}
            rows={3}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Ask about a concept, a step in a problem, or how to practise a topic..."
          />
          <small>{question.length}/1200</small>
        </label>

        <div className="study-tutor-starters" aria-label="Example questions">
          {STARTER_QUESTIONS.map((starter) => (
            <button type="button" key={starter} onClick={() => setQuestion(starter)}>
              {starter}
            </button>
          ))}
        </div>

        {error && <div className="notice" role="alert">{error}</div>}

        <div className="study-tutor-actions">
          <button className="primary" type="submit" disabled={loading || question.trim().length < 3}>
            <Send size={15} /> {loading ? "Thinking…" : "Ask tutor"}
          </button>
          {(answer || question) && (
            <button className="secondary small" type="button" onClick={resetTutor} disabled={loading}>
              <RotateCcw size={14} /> Start fresh
            </button>
          )}
        </div>
      </form>

      {answer && (
        <div className="study-tutor-answer" aria-live="polite">
          <strong>Let’s work it through</strong>
          <p>{answer}</p>
        </div>
      )}

      <p className="study-tutor-privacy">
        Your question is sent to the configured AI provider only when you submit it. Don’t include personal or sensitive information.
      </p>
    </section>
  );
}
