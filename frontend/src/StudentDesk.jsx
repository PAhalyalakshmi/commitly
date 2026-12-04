import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  CalendarDays,
  Clock3,
  GraduationCap,
  NotebookPen,
  Pencil,
  Plus,
  Search,
  Trash2,
  X
} from "lucide-react";

import RecallCards from "./RecallCards";
import TodayCommitments from "./TodayCommitments";
import {
  createEmptyStudentDesk,
  getStudentDeskStorageKey,
  normalizeStudentDesk
} from "./studentDeskData";

function createId() {
  return globalThis.crypto?.randomUUID?.() ||
    `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function readStudentDesk(storageKey) {
  try {
    const stored = localStorage.getItem(storageKey);
    if (!stored) return { data: createEmptyStudentDesk(), error: "" };
    return { data: normalizeStudentDesk(JSON.parse(stored)), error: "" };
  } catch {
    return {
      data: createEmptyStudentDesk(),
      error: "Study Desk data could not be loaded from this browser. Saving a new item will replace unreadable saved data."
    };
  }
}

function StudyShortcuts() {
  return (
    <div className="student-desk-shortcuts" aria-label="More student tools">
      <Link to="/commitments"><CalendarDays size={16} /> Plan study tasks</Link>
      <Link to="/learn"><BookOpen size={16} /> Practice questions</Link>
      <Link to="/conversation"><GraduationCap size={16} /> Learn a language</Link>
      <Link to="/progress"><Clock3 size={16} /> View progress</Link>
    </div>
  );
}

export default function StudentDesk({ user }) {
  const storageKey = getStudentDeskStorageKey(user.id);
  const [initialData] = useState(() => readStudentDesk(storageKey));
  const [desk, setDesk] = useState(initialData.data);
  const [storageError, setStorageError] = useState(initialData.error);
  const [activeTab, setActiveTab] = useState("today");
  const [search, setSearch] = useState("");

  const [noteDraft, setNoteDraft] = useState({
    subject: "",
    title: "",
    body: ""
  });
  const [editingNoteId, setEditingNoteId] = useState("");
  const [noteError, setNoteError] = useState("");

  function persist(nextDesk) {
    const normalized = normalizeStudentDesk(nextDesk);
    setDesk(normalized);
    try {
      localStorage.setItem(storageKey, JSON.stringify(normalized));
      setStorageError("");
    } catch (error) {
      setStorageError(`Could not save your Study Desk in this browser: ${error.message}`);
    }
  }

  function submitNote(event) {
    event.preventDefault();
    setNoteError("");
    if (!editingNoteId && desk.notes.length >= 200) {
      setNoteError("Your notebook has reached its 200-note limit. Delete an old note before adding another.");
      return;
    }
    const record = {
      ...noteDraft,
      id: editingNoteId || createId(),
      subject: noteDraft.subject.trim(),
      title: noteDraft.title.trim(),
      body: noteDraft.body.trim(),
      updatedAt: new Date().toISOString()
    };
    const notes = editingNoteId
      ? desk.notes.map((item) => item.id === editingNoteId ? record : item)
      : [record, ...desk.notes];
    persist({ ...desk, notes });
    setNoteDraft({ subject: "", title: "", body: "" });
    setEditingNoteId("");
  }

  function editNote(item) {
    setNoteDraft({
      subject: item.subject,
      title: item.title,
      body: item.body
    });
    setEditingNoteId(item.id);
  }

  function deleteNote(id) {
    if (editingNoteId === id) {
      setEditingNoteId("");
      setNoteDraft({ subject: "", title: "", body: "" });
    }
    persist({ ...desk, notes: desk.notes.filter((item) => item.id !== id) });
  }

  const visibleNotes = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return [...desk.notes]
      .sort((first, second) => second.updatedAt.localeCompare(first.updatedAt))
      .filter((note) => !query || (
        `${note.subject} ${note.title} ${note.body}`.toLocaleLowerCase().includes(query)
      ));
  }, [desk.notes, search]);

  return (
    <div className="student-desk-page">
      <div className="page-title student-desk-heading">
        <div>
          <div className="eyebrow">YOUR EVERYDAY STUDY SPACE</div>
          <h1>Today’s Study Desk</h1>
          <p className="muted">
            See only today’s Commitments, with optional subject notes and Recall Cards alongside your daily plan.
          </p>
        </div>
        <div className="student-desk-counts">
          <span>{desk.notes.length} notes</span>
          <span>{desk.cards.length} recall cards</span>
        </div>
      </div>

      <StudyShortcuts />

      <div className="student-desk-privacy">
        <NotebookPen size={16} />
        Today’s commitments come from your account. Notes and Recall Cards are saved in this browser only.
      </div>

      {storageError && <div className="notice student-desk-error" role="alert">{storageError}</div>}

      <div className="student-desk-tabs" role="group" aria-label="Study Desk tools">
        <button
          type="button"
          aria-pressed={activeTab === "today"}
          className={activeTab === "today" ? "active" : ""}
          onClick={() => setActiveTab("today")}
        >
          <CalendarDays size={17} /> Today
        </button>
        <button
          type="button"
          aria-pressed={activeTab === "notes"}
          className={activeTab === "notes" ? "active" : ""}
          onClick={() => setActiveTab("notes")}
        >
          <BookOpen size={17} /> Subject notes
        </button>
        <button
          type="button"
          aria-pressed={activeTab === "recall"}
          className={activeTab === "recall" ? "active" : ""}
          onClick={() => setActiveTab("recall")}
        >
          <BookOpen size={17} /> Recall Cards
        </button>
      </div>

      {activeTab === "today" ? (
        <TodayCommitments user={user} />
      ) : activeTab === "notes" ? (
        <div
          className="student-desk-layout student-desk-notes-layout"
          aria-label="Subject notes"
        >
          <form className="panel create-form student-desk-form" onSubmit={submitNote}>
            <h2>{editingNoteId ? "Edit note" : "Create a quick note"}</h2>
            <label>
              Subject or module <span className="muted">(optional)</span>
              <input
                maxLength={80}
                value={noteDraft.subject}
                onChange={(event) => setNoteDraft({ ...noteDraft, subject: event.target.value })}
                placeholder="e.g. Advanced machine learning"
              />
            </label>
            <label>
              Note title
              <input
                maxLength={120}
                required
                value={noteDraft.title}
                onChange={(event) => setNoteDraft({ ...noteDraft, title: event.target.value })}
                placeholder="e.g. Key points from the research paper"
              />
            </label>
            <label>
              Your notes
              <textarea
                maxLength={10000}
                required
                rows={7}
                value={noteDraft.body}
                onChange={(event) => setNoteDraft({ ...noteDraft, body: event.target.value })}
                placeholder="Write a summary, formula, research question, or reminder..."
              />
            </label>
            {noteError && <div className="notice" role="alert">{noteError}</div>}
            <div className="student-desk-form-actions">
              <button className="primary" type="submit">
                <Plus size={16} /> {editingNoteId ? "Save changes" : "Save note"}
              </button>
              {editingNoteId && (
                <button
                  className="secondary"
                  type="button"
                  onClick={() => {
                    setEditingNoteId("");
                    setNoteError("");
                    setNoteDraft({ subject: "", title: "", body: "" });
                  }}
                >
                  <X size={16} /> Cancel
                </button>
              )}
            </div>
          </form>

          <section className="student-desk-note-list">
            <div className="student-desk-note-toolbar">
              <div>
                <h2>Your notes</h2>
                <p className="muted">{visibleNotes.length} matching notes</p>
              </div>
              <label className="student-desk-search">
                <Search size={16} />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search your notes"
                  aria-label="Search your notes"
                />
              </label>
            </div>
            {visibleNotes.length ? (
              <div className="student-desk-notes">
                {visibleNotes.map((note) => (
                  <article className="student-desk-note" key={note.id}>
                    <div className="student-desk-note-heading">
                      <div>
                        {note.subject && <span className="student-desk-subject">{note.subject}</span>}
                        <h3>{note.title}</h3>
                      </div>
                      <div className="student-desk-item-actions">
                        <button type="button" aria-label={`Edit ${note.title}`} onClick={() => editNote(note)}>
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${note.title}`}
                          onClick={() => deleteNote(note.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <p>{note.body}</p>
                    {Number.isFinite(Date.parse(note.updatedAt)) && note.updatedAt && (
                      <small>Updated {new Date(note.updatedAt).toLocaleDateString()}</small>
                    )}
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-card student-desk-empty">
                <BookOpen size={26} />
                <h3>{search ? "No notes match that search" : "Your notebook is ready"}</h3>
                <p>{search ? "Try another subject or keyword." : "Save a formula, reading summary, lab observation, or research question to revisit."}</p>
              </div>
            )}
          </section>
        </div>
      ) : (
        <RecallCards
          cards={desk.cards}
          onChange={(cards) => persist({ ...desk, cards })}
          user={user}
        />
      )}
    </div>
  );
}
