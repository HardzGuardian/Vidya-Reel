# VidyaReel

A private school feed for short educational videos. The multi-user application lives in `web/`, `school/` and `db/`. See [the plan](BUILD_PLAN.md) and [tested milestones](EXECUTION.md).

## Start on the configured Windows PC

Double-click **Start VidyaReel.cmd** in the project folder. Keep the server window open. The launcher opens the local site and supplies a private one-time key on first use. Enter your school name and choose the first administrator’s username and password. Do not share the setup link. Once configured, use [the local app](http://127.0.0.1:8766/).

1. Have the teacher choose **Teacher sign-up**. In the administrator account, verify their identity and approve the request under **People**.
2. The teacher creates a class under **Classes** and shares the class code privately. Students choose **Student sign-up**. Use separate browser profiles to try the accounts on one computer.
3. In **Create reel**, use **Add source** to upload a chapter photo or PDF, or paste approved notes. Select the page language, correct the extracted text and index the pages. A chapter begins private. Use **Share with class** for student access in **Ask**.
4. Review the suggested topic, find a supporting passage, inspect the page and choose **Use in reel**. A teacher can also fill the lesson fields manually. On **Video**, edit the storyboard, check the previews and choose **Render narrated MP4**. Another option is to import an MP4 you have permission to use.
5. Review the quiz, save the draft and open it under **My reels**. Check the pronunciation, citation, explanation and answer before publishing. Students can watch, follow, save, report, practise and retry missed questions. Use **Moderation** to review reports or block a post.
6. **Play** includes a rotating mate-in-one puzzle, two levels of computer chess, local two-player chess, Number Target, Put It in Order and Science Match. Game statistics are self-reported and independent of quiz attempts.

## Build a multi-scene reel

1. Choose **Create reel** and enter any subject. A draft from a reviewed page comes with suggested scenes. For a manual lesson paste your script into **Narration** and select **Auto-arrange**. With a single paragraph, sentences become scenes. With multiple lines, each line groups a scene. After scene seven the rest stays together in scene eight. Review the result, especially abbreviations, dates and numbers.
2. Select a scene number, choose Milo the cat, Tara the owl, Byte the robot or Rumi the elephant, then choose the visual. You can keep one presenter throughout. The same characters work in every subject. Use **Add scene** or the copy, move and delete buttons to refine the sequence. The editor supports up to eight scenes, 500 characters per scene and 750 total, including line breaks.
3. Use a presenter, key idea, question, comparison, steps or timeline for any subject. For a comparison type `Noun | Verb`. Timelines and steps take two to four entries, such as `Read | Add | Display`. A fraction wheel takes a positive fraction up to one with at most 16 parts. An angle takes 1–180 degrees. Other animations cover the water cycle, sound waves, RGB light mixing and four science demonstrations.
4. Preview each illustration, select a voice and pace, then render. The local encoder times scene changes to the narration and holds question cards briefly so learners have time to think. The separate **Quiz** step records answers. Editing the storyboard clears the attached local render. **Recent clips** can reload a rendered storyboard for the same subject and language from the teacher's latest twelve jobs. Render before leaving the editor to keep a copy.
5. Review the final clip with audio. The local AI selects evidence and synthesizes speech when the models are installed. Rules suggest visuals and presenters, and the renderer draws the animation from templates. Teachers should check every match. The optional external video workflow uses a separate prompt and approval process.

## Fresh Windows installation

The tested environment uses Python 3.10, Node 22, Chrome, FFmpeg with libx264 and libass, PostgreSQL 18, Git, Nirmala UI, Arial Bold and Visual Studio 2022 Community with C++ build tools. Put postgres.exe, ffmpeg, ffprobe, node and Python on PATH. The local database helper copies PostgreSQL into .vr and builds pinned pgvector 0.8.2 there. If your Visual Studio edition differs, set the vcvars64 path in db/setup.ps1 accordingly.

Run in PowerShell from the repository root.

```powershell
npm ci
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python models_setup.py
.venv\Scripts\python voice_setup.py
.\db\setup.ps1
.venv\Scripts\python db\local.py
npm run school:build
.venv\Scripts\python manage.py open
```

The retrieval and answer models need approximately 1.13 GB of downloads. The optional neural voices need another 420 MB. The voice installer checks the pinned model assets against SHA-256 digests. The local cluster listens on loopback port 55439. Migrations run at startup. Use `manage.py` without arguments to run headless. Use `.venv\Scripts\python manage.py reset USERNAME` at the operator console to set a new password and revoke sessions. Stop the app with Ctrl+C, then use `.venv\Scripts\python db\local.py stop` if you also want PostgreSQL stopped.

## What runs locally

- FastAPI, React, TypeScript, PostgreSQL and pgvector. Private clips are served through authenticated endpoints. The default server binds to this PC only. No starter accounts or school records are installed.
- Tesseract OCR supports English, Hindi and Marathi. The source editor accepts up to 50 pages and 15 MB. Search ranks page fragments using multilingual MiniLM vectors, BM25 and lexical overlap. Qwen2.5-0.5B is constrained to select source text. Relevance can be imperfect. A heading alone may lack an explanation. Use an approved chapter to supply the missing facts.
- The source editor separates the quoted passage from teaching suggestions. Inertia, evaporation, closed circuits and photosynthesis have curated questions, applications and animated diagrams in three languages. A teacher can choose recall or application when both are available. Other topics use a general outline. If evidence is weak, correct the page or supply a fuller source. The system does not translate an uploaded chapter.
- The four animated characters use different pitch and tempo settings on the selected language voice. A single still illustration with up to 500 characters of narration is also available. The neural options use [Kokoro](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) for Hindi and English and [Bol TTS Marathi](https://huggingface.co/shreyask/bol-tts-marathi-onnx) for Marathi. Standard local speech uses eSpeak NG. FFmpeg produces 540 × 960 H.264 with AAC and captions. Mouth opening follows audio level. Caption chunks are timed proportionally within sentences. Review the voice, diagram and quiz before publishing.
- Teachers can enter a chapter and sequence number. Students select the chapter in the class library. Under **Source and reporting**, select **Data saver** for a derived rendition up to 360 × 640. A smaller master or a failed transcode uses the original. Generated low-data files are disposable and regenerated from backed-up masters.
- For a short interruption choose **Prepare offline practice** and leave the reel open. To close the tab, use **Keep offline for 24 hours** and set a separate passphrase on a personal device. The browser stores an encrypted lesson and video in IndexedDB. After disconnecting, revisit the school URL in the same browser profile and unlock the download. The offline reader needs localhost or HTTPS and service workers. It does not cache school API responses. Pending choices and game results are stored separately in browser storage and sync after reconnection under the original account. The reader enforces expiry on access using the device clock. Storage cleanup runs on later visits. Offline playback cannot detect withdrawal until reconnecting. Clear downloads on shared devices.
- Game results and offline answers are practice. Online attempts are counted separately. Unfinished games resume in the same browser.

## Optional Higgsfield workflow

Paid generation starts disabled. Local video works independently. See the [Seedance 2.0 schema](https://open.higgsfield.ai/models/bytedance/seedance-2.0/text-to-video/api-reference) and [request lifecycle](https://docs.higgsfield.ai/docs/concepts/requests). Only enable this on a server with permission to share the displayed prompt. The normal renderer never sends a lesson outside this PC.

1. Set process variables from .env.example in the school server environment. The app does not read .env automatically. Set VIDYA_HF_KEY to the server-side key ID and secret separated by a colon. Keep the key out of the browser and Git. Set VIDYA_HF_RATE_1E4 to your verified USD price per second multiplied by 10,000 and VIDYA_HF_CAP_CENTS to the total school reservation limit in US cents. Set VIDYA_HF_MEDIA_HOST to the exact verified HTTPS download hostname, without a scheme, wildcard or path. Enable VIDYA_HF_ENABLE=1 only after checking policy and account pricing. Restart the service.
2. In Video, open **Use Higgsfield instead**. Check the prompt and request approval. Only the prompt, duration, aspect ratio, resolution and audio flag go to the service. Admins inspect the text and estimate in **Renders** and explicitly authorize each paid request. The adapter requests 720p portrait clips of 4–15 seconds.
3. Select **Check generation** after submission, then **Use this MP4** when the teacher sees a completed job. Save the draft promptly to store a private normalized copy. If the provider host differs, verify it with the operator or upload the provider MP4 manually. Inspect all content before publication.
4. The application limit applies to cumulative reserved estimates. It cannot guarantee the provider invoice. The app keeps reservations after errors, does not automatically retry uncertain submissions, and blocks duplicate requests. For stuck or unknown jobs, check the provider console and reconcile charges before further work. There is no automatic billing reconciliation or reservation release. Use provider-side limits as well. Only mocked provider calls have been tested.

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
.venv\Scripts\python -X utf8 -m tests.retrieval_bench
.venv\Scripts\python -X utf8 -m tests.render_samples
.venv\Scripts\python -X utf8 -m tests.story_samples
```

The browser suite runs Chrome against port 8791 using isolated test accounts and a new local database. Synthetic test databases and browser artifacts stay local for inspection. Run the suites one at a time on slower PCs. The historical single-user demo still uses the root Vite scripts, server.py and port 8765. It is separate from the school app.

## Before a school deployment

Arrange school approval, secure hosting with HTTPS, access controls, monitoring, data retention, provider licensing and a supervised trial. Test retrieval against teacher-reviewed questions in each language, speech quality, physical phones and restore procedures. The current build has been exercised on a single Windows PC.
