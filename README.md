# VidyaReel

A private school feed for short educational videos. The multi-user application lives in `web/`, `school/` and `db/`. See [the plan](BUILD_PLAN.md) and [tested milestones](EXECUTION.md).

## Start on the configured Windows PC

Double-click **Start VidyaReel.cmd** in the project folder. Keep the server window open. The launcher opens the local site and supplies a private one-time key on first use. Enter your school name and choose the first administrator’s username and password. Do not share the setup link. Once configured, use [the local app](http://127.0.0.1:8766/).

1. Have the teacher choose **Teacher sign-up**. In the administrator account, verify their identity and approve the request under **People**.
2. The teacher creates a class under **Classes** and shares the class code privately. Students choose **Student sign-up**. Use separate browser profiles to try the accounts on one computer.
3. In **Create reel**, use **Add source** to upload a chapter photo or PDF, or paste approved notes. Select the page language, correct the extracted text and index the pages. A chapter begins private. Use **Share with class** for student access in **Ask**.
4. Review the suggested topic, find a supporting passage, inspect the page and choose **Use in reel**. A teacher can also fill the lesson fields manually. Edit the narration, choose the animated cat or a still illustration and render the MP4. Another option is to import an MP4 you have permission to use.
5. Review the quiz, save the draft and open it under **My reels**. Check the pronunciation, citation, explanation and answer before publishing. Students can watch, follow, save, report, practise and retry missed questions. Use **Moderation** to review reports or block a post.
6. **Play** includes a rotating mate-in-one puzzle, two levels of computer chess, local two-player chess, Number Target, Put It in Order and Science Match. Game statistics are self-reported and independent of quiz attempts.

## Fresh Windows installation

The tested environment uses Python 3.10, Node 22, Chrome, FFmpeg with libx264 and libass, PostgreSQL 18, Git, Nirmala UI and Visual Studio 2022 Community with C++ build tools. Put postgres.exe, ffmpeg, ffprobe, node and Python on PATH. The local database helper copies PostgreSQL into .vr and builds pinned pgvector 0.8.2 there. If your Visual Studio edition differs, set the vcvars64 path in db/setup.ps1 accordingly.

Run in PowerShell from the repository root.

```powershell
npm ci
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python models_setup.py
.\db\setup.ps1
.venv\Scripts\python db\local.py
npm run school:build
.venv\Scripts\python manage.py open
```

The language models need approximately 1.13 GB of downloads in addition to dependencies. The local cluster listens on loopback port 55439. Migrations run at startup. Use `manage.py` without arguments to run headless. Use `.venv\Scripts\python manage.py reset USERNAME` at the operator console to set a new password and revoke sessions. Stop the app with Ctrl+C, then use `.venv\Scripts\python db\local.py stop` if you also want PostgreSQL stopped.

## What runs locally

- FastAPI, React, TypeScript, PostgreSQL and pgvector. Private clips are served through authenticated endpoints. The default server binds to this PC only. No starter accounts or school records are installed.
- Tesseract OCR supports English, Hindi and Marathi. The source editor accepts up to 50 pages and 15 MB. Search ranks page fragments using multilingual MiniLM vectors, BM25 and lexical overlap. Qwen2.5-0.5B is constrained to select source text. Relevance can be imperfect. A heading alone may lack an explanation. Use an approved chapter to supply the missing facts.
- Script prompts and quiz blanks are derived from reviewed source material. There is no automatic translation. Local eSpeak NG narration drives the animated presenter’s mouth by audio level. FFmpeg outputs 540 × 960 H.264 with AAC and timed captions. Expect a synthetic voice and approximate mouth movement. Higgsfield currently uses a copyable prompt and manual MP4 import. The app makes no paid requests.
- For a connection interruption, open **Source and reporting → Prepare offline practice** before disconnecting. Keep that reel open. The video is held in memory until you leave it. The browser stores pending choices and game results by account and resends them on reconnect. Quiz feedback requires the server. Offline practice counts separately. Unfinished games resume on the same browser. No offline login or persistent video pack is available.

## Backups and recovery

Git history covers code. Database records, private files, models, bootstrap keys, browser state, personal PDFs and local credentials stay out of Git. Restrict access to .vr and keep encrypted backups on separate storage.

Stop the web server before making a local backup. Run `.venv\Scripts\python -m db.backup` and retain the entire printed directory. This includes account hashes and media. Sessions are excluded. Restore only a trusted backup using `.venv\Scripts\python -m db.backup restore "FULL_DIRECTORY_PATH"`. This creates a new database and folder and verifies counts and file checksums. To inspect that copy with the regular server stopped, use `.venv\Scripts\python -m db.backup preview recovered_NAME` with the printed recovery name. The original remains the default. Never restore an untrusted database dump.

For code rollback, create a separate working tree at a known Git tag before deciding which changes to revert. Keep database schema compatibility in mind. The tags `prototype-baseline` and `school-m1` preserve earlier stages.

## Verification

```powershell
npm run school:check
npm run school:build
.venv\Scripts\ruff check school db tests manage.py
.venv\Scripts\python -X utf8 -m pytest tests -q
npm run school:test
```

The browser suite runs Chrome against port 8791 using isolated test accounts and a new local database. Synthetic test databases and browser artifacts stay local for inspection. Run the suites one at a time on slower PCs. The historical single-user demo still uses the root Vite scripts, server.py and port 8765. It is separate from the school app.

## Before a school deployment

Arrange school approval, secure hosting with HTTPS, access controls, monitoring, data retention, provider licensing and a supervised trial. Test retrieval against teacher-reviewed questions in each language, speech quality, physical phones and restore procedures. The current build has been exercised on a single Windows PC.
