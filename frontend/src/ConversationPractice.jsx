import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  MessageCircle,
  Mic,
  RotateCcw,
  Send,
  Volume2
} from "lucide-react";
import api from "./api";

const LANGUAGE_OPTIONS = [
  ["English", "en-IN"],
  ["Assamese", "as-IN"],
  ["Bengali", "bn-IN"],
  ["Bodo", "brx-IN"],
  ["Dogri", "doi-IN"],
  ["Gujarati", "gu-IN"],
  ["Hindi", "hi-IN"],
  ["Kannada", "kn-IN"],
  ["Kashmiri", "ks-IN"],
  ["Konkani", "kok-IN"],
  ["Maithili", "mai-IN"],
  ["Malayalam", "ml-IN"],
  ["Manipuri (Meitei)", "mni-IN"],
  ["Marathi", "mr-IN"],
  ["Nepali", "ne-NP"],
  ["Odia", "or-IN"],
  ["Punjabi", "pa-IN"],
  ["Sanskrit", "sa-IN"],
  ["Santali", "sat-IN"],
  ["Sindhi", "sd-IN"],
  ["Tamil", "ta-IN"],
  ["Telugu", "te-IN"],
  ["Urdu", "ur-IN"],
  ["Arabic", "ar-SA"],
  ["Chinese (Mandarin)", "zh-CN"],
  ["French", "fr-FR"],
  ["German", "de-DE"],
  ["Japanese", "ja-JP"],
  ["Korean", "ko-KR"],
  ["Portuguese", "pt-BR"],
  ["Russian", "ru-RU"],
  ["Spanish", "es-ES"],
  ["Other", ""]
];

const LEARNER_LEVELS = [
  "Beginner",
  "Intermediate",
  "Advanced",
  "Expert"
];

function getErrorMessage(error) {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  return "The conversation could not be sent. Please check your connection and try again.";
}

export default function ConversationPractice() {
  const [targetLanguage, setTargetLanguage] = useState("English");
  const [nativeLanguage, setNativeLanguage] = useState("Telugu");
  const [customTargetLanguage, setCustomTargetLanguage] = useState("");
  const [customNativeLanguage, setCustomNativeLanguage] = useState("");
  const [speechLocale, setSpeechLocale] = useState("en-IN");
  const [learnerLevel, setLearnerLevel] = useState("Beginner");
  const [scenario, setScenario] = useState("Everyday conversation");
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [voiceNote, setVoiceNote] = useState("");
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);
  const bottomRef = useRef(null);
  const sessionActive = messages.length > 0;
  const messageLimitReached = messages.length >= 12;
  const targetLanguageName = targetLanguage === "Other"
    ? customTargetLanguage.trim()
    : targetLanguage;
  const nativeLanguageName = nativeLanguage === "Other"
    ? customNativeLanguage.trim()
    : nativeLanguage;
  const starterPrompts = [
    `Translate a short sentence from ${nativeLanguageName || "my language"} to ${targetLanguageName || "my learning language"}.`,
    `Teach me three useful ${targetLanguageName || "target language"} words with ${nativeLanguageName || "native language"} meanings.`,
    `Practise a friendly conversation in ${targetLanguageName || "my learning language"}.`
  ];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  useEffect(() => () => {
    recognitionRef.current?.stop();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }, []);

  function chooseLanguage(language) {
    setTargetLanguage(language);
    setSpeechLocale(
      LANGUAGE_OPTIONS.find(([name]) => name === language)?.[1] || ""
    );
  }

  function startNewConversation() {
    recognitionRef.current?.stop();
    setMessages([]);
    setDraft("");
    setError("");
    setVoiceNote("");
  }

  async function sendMessage(event) {
    event?.preventDefault();
    const content = draft.trim();
    if (
      !content ||
      loading ||
      messageLimitReached ||
      !targetLanguageName ||
      !nativeLanguageName
    ) return;

    const nextMessages = [...messages, { role: "user", content }];
    setMessages(nextMessages);
    setDraft("");
    setError("");
    setLoading(true);

    try {
      const response = await api.post("/learn/conversation", {
        target_language: targetLanguageName,
        explanation_language: nativeLanguageName,
        learner_level: learnerLevel,
        scenario: scenario.trim(),
        messages: nextMessages
      });
      setMessages([
        ...nextMessages,
        { role: "assistant", content: response.data.reply }
      ]);
    } catch (requestError) {
      setMessages(messages);
      setDraft(content);
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  function startVoiceInput() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceNote("Voice input is not available in this browser. You can still type your message.");
      return;
    }

    setVoiceNote("");
    const recognition = new Recognition();
    recognition.lang = speechLocale.trim() || "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) setDraft((current) => `${current}${current ? " " : ""}${transcript}`);
    };
    recognition.onerror = (event) => {
      setVoiceNote(
        event.error === "not-allowed"
          ? "Microphone permission was denied. Type your message instead."
          : "Voice input stopped. You can continue by typing."
      );
    };
    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
    };

    try {
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
      setVoiceNote("Voice input could not start. You can continue by typing.");
    }
  }

  function speakMessage(content) {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      setVoiceNote("Speech playback is not available in this browser.");
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(content);
    utterance.lang = speechLocale.trim() || "en-US";
    window.speechSynthesis.speak(utterance);
  }

  return (
    <div className="conversation-practice">
      <header className="page-title">
        <div>
          <h1>Lingo Quest</h1>
          <p>Practise speaking between your language and a new one, with a patient AI partner.</p>
        </div>
        <MessageCircle size={25} aria-hidden="true" />
      </header>

      <section className="conversation-hero">
        <div className="conversation-hero-icon" aria-hidden="true">🌍</div>
        <div>
          <span className="progress-eyebrow">SPEAK • LEARN • GROW</span>
          <h2>Build a bridge from {nativeLanguageName || "your language"} to the world.</h2>
          <p>Choose the language you know and the one you want to learn. Ask for translations, practise speaking, and collect useful phrases as you chat.</p>
        </div>
      </section>

      <div className="conversation-layout">
        <aside className="conversation-settings panel">
          <div className="conversation-section-heading">
            <span className="conversation-step">1</span>
            <div>
              <h2>Set up your practice</h2>
              <p>Choose your language pair and practice style.</p>
            </div>
          </div>

          <fieldset disabled={sessionActive || loading}>
            <label htmlFor="native-language">I speak / explain in</label>
            <select
              id="native-language"
              value={nativeLanguage}
              onChange={(event) => setNativeLanguage(event.target.value)}
            >
              {LANGUAGE_OPTIONS.map(([language]) => (
                <option key={language} value={language}>{language}</option>
              ))}
            </select>

            {nativeLanguage === "Other" && (
              <label htmlFor="custom-native-language">
                Type your language
                <input
                  id="custom-native-language"
                  value={customNativeLanguage}
                  maxLength={48}
                  onChange={(event) => setCustomNativeLanguage(event.target.value)}
                  placeholder="Your first or strongest language"
                />
              </label>
            )}

            <label htmlFor="practice-language">I want to learn</label>
            <select
              id="practice-language"
              value={targetLanguage}
              onChange={(event) => chooseLanguage(event.target.value)}
            >
              {LANGUAGE_OPTIONS.map(([language]) => (
                <option key={language} value={language}>{language}</option>
              ))}
            </select>

            {targetLanguage === "Other" && (
              <label htmlFor="custom-target-language">
                Type the language to learn
                <input
                  id="custom-target-language"
                  value={customTargetLanguage}
                  maxLength={48}
                  onChange={(event) => setCustomTargetLanguage(event.target.value)}
                  placeholder="For example: Swahili"
                />
              </label>
            )}

            <p className="conversation-pair-hint">
              Write in either language. Your coach can translate your sentence and explain new words in your language.
            </p>

            <label htmlFor="learner-level">Your learning level</label>
            <select
              id="learner-level"
              value={learnerLevel}
              onChange={(event) => setLearnerLevel(event.target.value)}
            >
              {LEARNER_LEVELS.map((level) => <option key={level}>{level}</option>)}
            </select>

            <label htmlFor="practice-scenario">Conversation situation</label>
            <input
              id="practice-scenario"
              value={scenario}
              maxLength={120}
              onChange={(event) => setScenario(event.target.value)}
              placeholder="For example: ordering food"
            />

            <details className="conversation-voice-settings">
              <summary>Voice accent settings</summary>
              <label htmlFor="speech-locale">Speech locale code <span>(optional)</span></label>
              <input
                id="speech-locale"
                value={speechLocale}
                maxLength={24}
                onChange={(event) => setSpeechLocale(event.target.value)}
                placeholder="For example: te-IN"
              />
            </details>
          </fieldset>

          {sessionActive && (
            <p className="conversation-settings-hint">
              Start a new conversation to change these practice settings.
            </p>
          )}

          <div className="conversation-privacy">
            <strong>Privacy first</strong>
            <p>
              When you send a message, it is processed by the AI provider configured by this site.
              Commitly does not save your chat. The provider&apos;s privacy and retention policies may
              apply, so do not share passwords, contact details, or other private information.
            </p>
          </div>
        </aside>

        <section className="conversation-chat panel" aria-label="Language practice chat">
          <div className="conversation-chat-header">
            <div className="conversation-section-heading">
              <span className="conversation-step">2</span>
              <div>
                <h2>Your practice chat</h2>
                <p>{nativeLanguageName || "Choose your language"} → {targetLanguageName || "choose a language"} · {learnerLevel}</p>
              </div>
            </div>
            {sessionActive && (
              <button
                type="button"
                className="secondary small"
                onClick={startNewConversation}
                disabled={loading}
              >
                <RotateCcw size={14} /> New chat
              </button>
            )}
          </div>

          <div className="conversation-messages" role="log" aria-live="polite" aria-relevant="additions">
            {messages.length === 0 ? (
              <div className="conversation-empty">
                <div className="conversation-empty-icon" aria-hidden="true">💬</div>
                <h3>Start your language adventure</h3>
                <p>
                  Try a translation prompt or write in {nativeLanguageName || "your language"} or{" "}
                  {targetLanguageName || "your learning language"}.
                </p>
                <div className="conversation-starters">
                  {starterPrompts.map((prompt) => (
                    <button
                      type="button"
                      key={prompt}
                      className="secondary small"
                      onClick={() => setDraft(prompt)}
                    >
                      {prompt} <ArrowRight size={13} />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message, index) => (
                <article
                  className={`conversation-message ${message.role}`}
                  key={`${message.role}-${index}`}
                >
                  <span className="conversation-message-label">
                    {message.role === "user" ? "You" : "Practice partner"}
                  </span>
                  <p>{message.content}</p>
                  {message.role === "assistant" && (
                    <button
                      type="button"
                      className="conversation-speak"
                      onClick={() => speakMessage(message.content)}
                      aria-label="Play this reply aloud"
                      title="Play aloud"
                    >
                      <Volume2 size={16} />
                    </button>
                  )}
                </article>
              ))
            )}
            {loading && (
              <div className="conversation-typing" role="status">Your practice partner is thinking…</div>
            )}
            <div ref={bottomRef} />
          </div>

          {error && <p className="conversation-error" role="alert">{error}</p>}
          {messageLimitReached && (
            <p className="conversation-limit-note">That was a great practice round. Start a new chat to continue.</p>
          )}

          <form className="conversation-composer" onSubmit={sendMessage}>
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  sendMessage(event);
                }
              }}
              maxLength={600}
              rows={2}
              disabled={loading || messageLimitReached}
              placeholder={`Write in ${targetLanguageName || "your learning language"} or ${nativeLanguageName || "your language"}…`}
              aria-label="Your message"
            />
            <div className="conversation-composer-actions">
              <span>{draft.length}/600 · Shift+Enter for a new line</span>
              <div>
                <button
                  type="button"
                  className={`secondary small ${listening ? "listening" : ""}`}
                  onClick={listening ? () => recognitionRef.current?.stop() : startVoiceInput}
                  disabled={loading || messageLimitReached}
                  aria-label={listening ? "Stop voice input" : "Use voice input"}
                  title="Voice input may be processed by your browser or its speech service."
                >
                  <Mic size={15} /> {listening ? "Stop" : "Speak"}
                </button>
                <button
                  type="submit"
                  className="primary small"
                  disabled={!draft.trim() || loading || messageLimitReached || !targetLanguageName || !nativeLanguageName}
                >
                  <Send size={14} /> Send
                </button>
              </div>
            </div>
          </form>

          {voiceNote && <p className="conversation-voice-note" role="status">{voiceNote}</p>}
          <p className="conversation-speech-note">
            Voice input and playback depend on your browser and device. Speech services may process audio separately;
            typing is always available.
          </p>
        </section>
      </div>
    </div>
  );
}
