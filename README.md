# Commitly

Commitly helps you plan daily commitments, start at their scheduled times, and review your progress.

## Focus and alarms

- Set a morning alarm time and enable task alarms under **Settings**.
- Grant browser notification permission and keep the app open for browser-based alarms. Notifications and sound can be limited by browser, operating-system, and background-tab settings.
- Morning and task alarms each allow one 5-minute snooze. A task can only be started at or after its scheduled start and remains available until the end of its local day; the API enforces this too.
- A 5-minute heads-up precedes task alarms. Complete quests to earn 50 XP, level up, build a streak, and unlock badges on the dashboard.
- Starting a task opens a dedicated focus view. Pause and resume are tracked separately so completed session time excludes pauses. Finish with session-only evidence or submit a live photo/video.
- Plan tasks for today after the configured planning time. A planned end is a target, not a hard stop: tasks can still be started, resumed, and submitted until 11:59 PM in the task's local day; unfinished tasks roll over as missed after midnight.
- Submitted media and session evidence appear in task history.
- Pick a character avatar or upload a JPEG, PNG, GIF, or WebP profile picture (up to 5 MB) from **Profile**.
- Organize tasks by school subject or activity, start from quick student templates for homework, flashcards, past papers, essays, vocabulary, and breaks, filter plans, and search history. **Progress** grows a subject skill tree from completed quests, alongside daily wins and perfect days.
- **Learn Lab: Curiosity Arcade** replaces school-level filters with themed quest stations for reasoning, numbers, General Knowledge, science, English, computer science, and study skills, plus a daily three-question Brain Quest and random Mystery Mix. Hints, instant explanations, confidence check-ins, and session-only teach-back reflections support practice without a timer or penalty. The AI Study Tutor adds level-aware explanations, a worked example, and a short practice check. Daily answers, Brain Sparks, and the learning streak are saved locally per account on that browser; General Knowledge uses static facts, not current affairs.
- **Lingo Quest** helps students learn a target language from a language they know, with compact dropdowns for all 22 Indian Scheduled Languages, common international languages, and a custom-language option. Students can type in either language, ask for translations, and get corrections and vocabulary explained in their chosen support language. It includes gentle coaching and optional voice input/playback, and requires a backend-configured, Chat Completions-compatible AI provider; messages are sent to that provider only when a student submits them.
- **Profile** shows level and XP progress. **Settings** includes browser notification permission controls.
- Switch between light and dark appearance, and enable optional Adventure effects for a more game-like study experience in **Settings**.
- The dashboard adds a rotating **Study Spark**: one practical learning insight and a small action to try that day. Completion is remembered locally per account and browser; sparks link directly to the relevant planning, Learn Lab, or language-practice activity.
- **Study Desk** shows only the Commitments for the current day in the user's local timezone—there is no future weekly schedule. It also keeps searchable subject notes and multilingual Recall Cards as optional tools. Notes and cards are stored per account in the current browser only; they are not synced across devices.

Focus view is not a device lock: a website cannot prevent switching to other tabs or apps. For reliable alarms while the browser is closed, use a native alarm app or operating-system notification service.

## Lingo Quest AI setup

Lingo Quest and the AI Study Tutor are disabled until an AI provider is configured. Copy `backend/.env.example` to `backend/.env` if you do not already have a backend environment file, then set `LANGUAGE_AI_API_KEY` to a key from a Chat Completions-compatible provider. You can also change `LANGUAGE_AI_BASE_URL` and `LANGUAGE_AI_MODEL` to match that provider. The default URL and model target OpenAI; check your provider's current model availability and pricing. Restart the backend after changing environment variables.

Keep the provider key in `backend/.env` only; do not put it in frontend configuration or source control. The backend sends Lingo Quest's selected languages, level, scenario, and current messages—or the Study Tutor's subject, level, and submitted question—to the configured provider. Commitly does not save or log this AI content; the provider's own privacy and retention policies apply. Conversation messages stay in the open page's memory and are cleared when the chat is reset or the page is closed. Students should not send passwords, contact details, or other private information. Optional voice input uses browser/device speech services, which may process audio separately; typing remains available.

## Development

Use Python 3.13 for the backend dependencies pinned in `backend/requirements.txt`.

In PowerShell, start MongoDB, then set up and run the API:

```powershell
cd E:\commitly\backend
py -3.13 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

In a second terminal, run the frontend:

```powershell
cd E:\commitly\frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Configure backend environment variables in `backend/.env`; the API uses MongoDB and stores uploaded evidence under `backend/uploads`.

For a frontend running on another host, set `VITE_API_BASE_URL` in `frontend/.env.local` to the backend API URL, including `/api` (for example, `https://api.example.com/api`).

For Android or iOS builds, set `VITE_API_BASE_URL` to an API URL the device can reach before syncing; `localhost` points to the device itself, not your development computer. After changing frontend code, run `npm run mobile:sync` from `frontend` to rebuild and copy the current web assets into both native projects. The API CORS configuration includes the default Capacitor origins; set `FRONTEND_URL` in `backend/.env` if your app uses a custom origin.

Run the backend behavior tests from `backend` with:

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

Run the frontend tests from `frontend` with:

```powershell
node --test
```