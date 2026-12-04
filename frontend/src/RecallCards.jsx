import { useEffect, useMemo, useState } from "react";
import {
  BookOpenCheck,
  Check,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X
} from "lucide-react";

import { formatCalendarDay } from "./dateTime";
import {
  getDueStudyCards,
  getStudyCardInterval,
  scheduleStudyCardReview
} from "./studyCards";

const EMPTY_CARD = { subject: "", front: "", back: "" };
const MAX_STUDY_CARDS = 500;

function createId() {
  return globalThis.crypto?.randomUUID?.() ||
    `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function formatInterval(milliseconds) {
  const minutes = Math.round(milliseconds / 60_000);
  if (minutes < 60) return `${minutes} min`;
  const days = Math.round(milliseconds / (24 * 60 * 60 * 1000));
  return `${days} day${days === 1 ? "" : "s"}`;
}

export default function RecallCards({ cards, onChange, user }) {
  const [draft, setDraft] = useState(EMPTY_CARD);
  const [editingId, setEditingId] = useState("");
  const [formError, setFormError] = useState("");
  const [search, setSearch] = useState("");
  const [answerRevealed, setAnswerRevealed] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const timezone = user.timezone || "UTC";
  const today = formatCalendarDay(now, timezone);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const dueCards = useMemo(
    () => getDueStudyCards(cards, now),
    [cards, now]
  );
  const reviewedToday = cards.filter((card) => (
    card.lastReviewedAt &&
    formatCalendarDay(card.lastReviewedAt, timezone) === today
  )).length;
  const currentCard = dueCards[0];
  const visibleCards = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return [...cards]
      .sort((first, second) => first.front.localeCompare(second.front))
      .filter((card) => !query || (
        `${card.subject} ${card.front} ${card.back}`.toLocaleLowerCase().includes(query)
      ));
  }, [cards, search]);

  function resetForm() {
    setDraft({ ...EMPTY_CARD });
    setEditingId("");
    setFormError("");
  }

  function submitCard(event) {
    event.preventDefault();
    setFormError("");
    if (!editingId && cards.length >= MAX_STUDY_CARDS) {
      setFormError("Your recall deck has reached its 500-card limit. Delete a card before adding another.");
      return;
    }

    const existing = cards.find((card) => card.id === editingId);
    const savedCard = {
      ...existing,
      id: editingId || createId(),
      subject: draft.subject.trim(),
      front: draft.front.trim(),
      back: draft.back.trim(),
      dueAt: existing?.dueAt || new Date(now).toISOString(),
      intervalDays: existing?.intervalDays || 0,
      repetitions: existing?.repetitions || 0,
      reviewCount: existing?.reviewCount || 0,
      lastReviewedAt: existing?.lastReviewedAt || ""
    };
    const nextCards = editingId
      ? cards.map((card) => card.id === editingId ? savedCard : card)
      : [savedCard, ...cards];
    onChange(nextCards);
    resetForm();
  }

  function editCard(card) {
    setDraft({
      subject: card.subject,
      front: card.front,
      back: card.back
    });
    setEditingId(card.id);
    setFormError("");
  }

  function deleteCard(id) {
    onChange(cards.filter((card) => card.id !== id));
    if (editingId === id) resetForm();
    setAnswerRevealed(false);
  }

  function rateCard(rating) {
    if (!currentCard) return;
    const reviewedCard = scheduleStudyCardReview(currentCard, rating, now);
    onChange(cards.map((card) => (
      card.id === currentCard.id ? reviewedCard : card
    )));
    setAnswerRevealed(false);
  }

  return (
    <div className="student-desk-recall-layout">
      <form className="panel create-form student-desk-form student-desk-recall-form" onSubmit={submitCard}>
        <h2>{editingId ? "Edit recall card" : "Create a recall card"}</h2>
        <p className="student-desk-recall-help">
          Write the question on the front and its answer on the back. Any language works.
        </p>
        <label>
          Subject or topic <span className="muted">(optional)</span>
          <input
            maxLength={120}
            value={draft.subject}
            onChange={(event) => setDraft({ ...draft, subject: event.target.value })}
            placeholder="e.g. Research methods"
          />
        </label>
        <label>
          Front · prompt or question
          <textarea
            maxLength={500}
            required
            rows={3}
            value={draft.front}
            onChange={(event) => setDraft({ ...draft, front: event.target.value })}
            placeholder="What do you want to remember?"
          />
        </label>
        <label>
          Back · answer or explanation
          <textarea
            maxLength={5000}
            required
            rows={5}
            value={draft.back}
            onChange={(event) => setDraft({ ...draft, back: event.target.value })}
            placeholder="Add the answer in your own words..."
          />
        </label>
        {formError && <div className="notice" role="alert">{formError}</div>}
        <div className="student-desk-form-actions">
          <button className="primary" type="submit">
            <Plus size={16} /> {editingId ? "Save changes" : "Add to recall deck"}
          </button>
          {editingId && (
            <button className="secondary" type="button" onClick={resetForm}>
              <X size={16} /> Cancel
            </button>
          )}
        </div>
      </form>

      <div className="student-desk-recall-content">
        <section className="student-desk-review-panel" aria-live="polite">
          <div className="student-desk-review-heading">
            <div>
              <span className="eyebrow">YOUR DAILY RECALL</span>
              <h2>Small reviews, stronger memory</h2>
            </div>
            <BookOpenCheck size={23} />
          </div>
          <div className="student-desk-review-stats">
            <span><b>{dueCards.length}</b> due now</span>
            <span><b>{reviewedToday}</b> cards reviewed today</span>
            <span><b>{cards.length}</b> in your deck</span>
          </div>

          {currentCard ? (
            <div className="student-desk-review-card">
              <div className="student-desk-review-meta">
                {currentCard.subject && <span className="student-desk-subject">{currentCard.subject}</span>}
                <span>{currentCard.reviewCount ? `${currentCard.reviewCount} reviews` : "New card"}</span>
              </div>
              <h3>{currentCard.front}</h3>
              {answerRevealed ? (
                <>
                  <div className="student-desk-answer">{currentCard.back}</div>
                  <p className="student-desk-rating-hint">How well did you remember it?</p>
                  <div className="student-desk-rating-actions">
                    <button className="secondary" type="button" onClick={() => rateCard("again")}>
                      Again · {formatInterval(getStudyCardInterval(currentCard, "again"))}
                    </button>
                    <button className="secondary" type="button" onClick={() => rateCard("good")}>
                      <Check size={15} /> Got it · {formatInterval(getStudyCardInterval(currentCard, "good"))}
                    </button>
                    <button className="primary" type="button" onClick={() => rateCard("easy")}>
                      <Sparkles size={15} /> Easy · {formatInterval(getStudyCardInterval(currentCard, "easy"))}
                    </button>
                  </div>
                </>
              ) : (
                <button className="secondary student-desk-reveal" type="button" onClick={() => setAnswerRevealed(true)}>
                  Reveal answer
                </button>
              )}
            </div>
          ) : (
            <div className="student-desk-review-empty">
              <Sparkles size={24} />
              <h3>You’re all caught up</h3>
              <p>
                {cards.length
                  ? "Your next reviews will appear here when they’re due."
                  : "Add a few cards in any language to start your first review."}
              </p>
            </div>
          )}
        </section>

        <section className="student-desk-card-library">
          <div className="student-desk-note-toolbar">
            <div>
              <h2>Recall deck</h2>
              <p className="muted">{visibleCards.length} cards</p>
            </div>
            <label className="student-desk-search">
              <Search size={16} />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search cards"
                aria-label="Search recall cards"
              />
            </label>
          </div>
          {visibleCards.length ? (
            <div className="student-desk-card-list">
              {visibleCards.map((card) => (
                <article className="student-desk-library-item" key={card.id}>
                  <div className="student-desk-library-copy">
                    {card.subject && <span className="student-desk-subject">{card.subject}</span>}
                    <strong>{card.front}</strong>
                    <p>{card.back}</p>
                    <small>
                      {Date.parse(card.dueAt) <= now
                        ? "Ready to review"
                        : `Next review ${new Date(card.dueAt).toLocaleDateString()}`}
                    </small>
                  </div>
                  <div className="student-desk-item-actions">
                    <button type="button" aria-label={`Edit card: ${card.front}`} onClick={() => editCard(card)}>
                      <Pencil size={14} />
                    </button>
                    <button type="button" aria-label={`Delete card: ${card.front}`} onClick={() => deleteCard(card.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-card student-desk-empty">
              <BookOpenCheck size={26} />
              <h3>{search ? "No cards match that search" : "Your recall deck is ready"}</h3>
              <p>{search ? "Try another topic or keyword." : "Create cards from lecture notes, reading, research, or practical work."}</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
