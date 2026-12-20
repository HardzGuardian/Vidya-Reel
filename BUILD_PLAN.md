# VidyaReel | Full project build plan

See [the implementation record](EXECUTION.md) for verified milestones. M1 used three isolated browser contexts on one PC and a private local media directory.

**Proposed first release** — A private, multi-user learning platform for one school. Verified teachers post short, syllabus-based AI videos to their classes. Students watch, answer, ask questions, play and revise. Administrators verify staff and moderate content.

**First proof of progress** — Sign in on two devices with different accounts. A teacher posts a real video and a question. A student sees the post, answers and receives an explanation. The teacher sees the attempt. Refresh both devices and restart the server. The result must survive. This is the first milestone, not the release finish line.

## 1. Scope and decisions

| Decision | Proposed starting point | Reason |
|---|---|---|
| Audience | One school, Class 9 Science, two or three Maharashtra Board chapters | Keeps accuracy, classroom testing and cost measurable. Confirm the textbook edition with the school. |
| Experience | Vertical 9:16 feed. Start with 12–15 seconds per concept and one optional, ungraded question. Combine related reels in chapter playlists. | Students can predict, answer and replay. Test pacing with students before fixing the length. |
| Languages | Marathi and Hindi narration and captions. Keep English as a selectable option. | Retains the original language goals. Have a teacher check pronunciation and terminology. |
| Publishing | Only verified teachers assigned to the class may post. Teachers review every final video and answer key. Admins can remove or return posts for review. | Prevents accidental publication and keeps responsibility clear. |
| AI video | Instrumented Higgsfield integration, with reusable original characters and short scripts. Support MP4 import and a local narrated render when the provider is unavailable. | Proves real automation while keeping classes usable during outages. |
| Distribution | Responsive installable web app, school-only HTTPS access, low-data playback and downloadable lessons | A single deployment serves browsers and phones. A public social network is outside the initial scope. |

The original SRS describes longer video lessons, local deployment and no grading. The revised product makes reels the entry point. Keep longer lessons as optional linked explanations. Games and quizzes are practice activities. Real multi-user access, shared persistence and a deployed school environment extend the original scope. Update the SRS and project report as milestones pass.

## 2. What exists and what changes

| Existing project | Keep | Replace or complete |
|---|---|---|
| app.jsx, learning.jsx, style.css, ux.css | Feed design, guided teacher flow, caption controls, responsive layout and interactions | Split by feature, migrate to TypeScript incrementally, add accessible loading, empty, offline, failure and retry states. Remove demo roles and hard-coded analytics. |
| model.js, questions.mjs, art/ | Original teaching examples and artwork as development fixtures | Store content, progress, attempts, reactions and media on the server. Production starts empty. Never silently promote browser data into school records. |
| server.py | FastAPI, Python ingestion and local development entry point | Add versioned APIs, real identity, class permissions, shared database, object storage and workers. Replace the local-only request header with verified sessions and authorization. |
| rag.py, ocr.cjs | Multilingual MiniLM, keyword search, OCR, local Qwen excerpt selection and citation checks | Index by school and textbook version. OCR scanned PDFs. Separate grounded script and quiz generation from extractive Q&A. Evaluate Marathi and Hindi independently. |
| Higgsfield prompt export and local MP4 import | Useful review and fallback paths | Submit jobs from the server, track costs and failures, persist the result, render captions and require final teacher review. |
| check.mjs, visual-check.mjs, verify-local.mjs, verify_rag.py | Interaction, layout and retrieval tests | Replace role-switch tests with separate authenticated browsers. Add access, media, worker recovery, offline and cost tests. |

## 3. What a complete lesson looks like

Use **inertia on a school bus** as the first end-to-end lesson. The teacher enters a topic or photographs a page. If the photo only lists syllabus headings, extract the topic and find supporting teaching material in the approved textbook. Do not infer an explanation from a heading alone.

1. The teacher confirms the chapter, language, target class and source passage. The app highlights low-confidence OCR for correction.
2. The app drafts a hook, an example, a short explanation, a visual prompt and a question with three choices. Each factual claim and the answer explanation link to the source version and page.
3. The teacher checks the draft and sees the estimated cost before rendering. A recurring original cat is the first visual style. The cat can lean forward when the bus brakes. Its movement should illustrate inertia accurately.
4. The worker makes the clip, narration and captions. The teacher watches the actual result and corrects any error. Changing the approved content requires a new review.
5. A student watches the reel. Playback pauses for “Why did the cat lean forward?” The app offers A. Inertia, B. Heat, C. Magnetism. The student can answer, skip, replay or open a cited explanation. The quiz is an interactive layer separate from the video.
6. A wrong answer adds inertia to that student's revision queue. Science Match pairs the term with its meaning. The teacher sees how many students were unsure and can post a follow-up.

## 4. Architecture

Keep the working React/Vite interface and FastAPI backend. This avoids a framework rewrite while preserving the existing interaction design. Deploy the frontend and API under one origin. Use a separate Python process for long-running work. Start with a PostgreSQL jobs table and a worker with leases, retries and recovery. Add a separate queue service only if measured load requires it.

```mermaid
flowchart LR
  A[Student, teacher and admin browsers] --> B[React PWA]
  B --> C[FastAPI and authorized sessions]
  C --> D[(PostgreSQL and pgvector)]
  C --> E[Private object storage]
  D --> F[Python job worker]
  F --> G[OCR and textbook retrieval]
  F --> H[Script and quiz generation]
  F --> I[Higgsfield video and speech provider]
  F --> J[FFmpeg and captions]
  F --> E
  F --> D
```

### Data ownership

| Area | Persistent records and important rules |
|---|---|
| Identity | Schools, classes, users, memberships, teacher approvals, invitations and sessions. Scope all reads and writes by authenticated membership. |
| Curriculum | Board, grade, subject, language, textbooks, immutable editions, documents, pages, chunks and embeddings. Track source permissions and OCR review. |
| Creation | Reels, revisions, scenes, citations, media variants, generation jobs, provider request IDs, spend reservations and costs. Approvals refer to a specific revision. |
| Learning | Teacher follows, saves, likes, playback progress, quiz items, attempts, game sessions, missed concepts and feedback. A student may access only their own practice history. |
| Operations | Moderation reports, publication history, audit events, failed jobs, budget limits and usage summaries. |

**Publication lifecycle** — Draft → Script reviewed → Rendering → Ready for review → Teacher approved → Published → Unpublished or archived. Keep failed generation separate from publication state. Editing a published post creates a private revision. Keep the previous approved version live until replaced or explicitly removed. Withdrawal removes feed access and prevents new downloads.

**API groups** — Build sessions and memberships first, then sources and retrieval, reels and revisions, generation jobs, feed and progress, attempts and games, and moderation and usage. The server derives identity and class permissions. Never send an answer key with the initial online quiz payload. An offline practice pack may contain answers, so report offline attempts separately from supervised assessment.

## 5. Delivery milestones

Estimates assume one developer working 15–20 focused hours per week. These are planning ranges. External service access, school permissions and teacher review can extend calendar time.

| Milestone | Estimated effort | Deliverable and acceptance test |
|---|---:|---|
| M0 · Prepare the project | 6–10 h | Create version control, preserve a baseline, separate application code from PDFs, generated files and model weights, add environment templates and a reproducible development setup. Run existing tests. |
| M1 · Real accounts and publishing | 32–44 h | Add identity, student enrollment, verified teachers, admin controls, database migrations and private MP4 storage. Publish one real uploaded lesson with a manually entered quiz. Pass the two-device test and prove students cannot publish or read another class's drafts. |
| M2 · Trusted textbook library | 24–34 h | Unify teacher and admin source ingestion. Support photos, searchable PDFs and scanned pages. Add OCR correction, citation previews, document filtering and source deletion. Validate retrieval against actual approved chapters. |
| M3 · AI Reel Studio | 22–32 h | Generate structured scripts, quiz choices, correct answers and explanations from retrieved material. Validate citations and provide editable previews. Test topic, photo, syllabus heading, unsupported topic and unreadable upload flows. |
| M4 · Real video pipeline | 32–48 h | Connect Higgsfield and speech generation behind server adapters. Add cost estimates, job progress, retries, asset storage, thumbnails, subtitle timing, 360p and higher-quality output. Produce a real approved clip in each pilot language. |
| M5 · Student learning experience | 24–36 h | Feed pagination, one active video, accessible playback, teacher following, saves, progress, quiz feedback, missed-question practice, Science Match, chapter playlists and cited Ask Vidya. Verify progress across devices and refreshes. |
| M5a · Play tab and chess | 32–48 h | Add playable chess and short puzzles, Number Target and Put It in Order. Integrate Science Match into the same Play tab. Test offline play, resuming a game and syncing results. |
| M6 · School operations and offline use | 22–32 h | Real analytics, moderation queue, reported content, budget and job history, offline packs, retry-safe synchronization and language settings. Complete an offline lesson and sync one attempt exactly once. |
| M7 · Deployment and pilot | 20–30 h | Deploy staging and school environments, check permissions, restore a backup, test low-end phones, run teacher and student trials, address defects and provide setup, operation and project documentation. |
| **Total** | **214–314 h** | **About 11–21 part-time weeks**, excluding external waiting time. Re-estimate after M1 and the first paid video experiment. |

Run a small voice and character feasibility test early in M1 once a spending limit and credentials are available. Test one line in Marathi and one in Hindi. Use the same original character image across both. Compare pronunciation, lip movement, concept accuracy, cost and elapsed time. If speech quality is poor, test a separate reviewed voice track before scaling. Authentication, storage and classroom features can proceed independently.

## 6. First sprint backlog

Complete these in dependency order. Each item has an observable result.

- [x] **VR-01** — Preserve the prototype baseline, isolate demo fixtures, add reproducible setup, linting and automated test commands.
- [x] **VR-02** — Start PostgreSQL with pgvector and private development object storage. Apply migrations to an empty database and verify restore.
- [x] **VR-03** — Create the first school and admin through a one-time setup command. Implement sign-in, sign-out, session expiry, recovery and staff verification.
- [x] **VR-04** — Let an approved teacher create a class and invite students through expiring codes. Test rejected and revoked access.
- [x] **VR-05** — Store one teacher-owned draft, media file, three-choice quiz and source attribution. Validate the file and play it from a second teacher session.
- [x] **VR-06** — Require teacher review to publish. Return only published revisions for enrolled students. Enforce access on direct media requests.
- [x] **VR-07** — Submit an attempt with a unique request ID. Grade it on the server, record it once, return an explanation, and display the result on the teacher dashboard.
- [x] **VR-08** — Exercise two separate accounts in independent browsers, restart the service, verify persistence, then unpublish and verify withdrawal.

## 7. AI quality and cost controls

### Retrieval and generation

- Restrict retrieval to permitted sources before ranking. Filter by school, board, grade, subject, language and edition. Store PDF page index and printed page label separately.
- Compare lexical and vector results against a teacher-labelled evaluation set. Start with 30 answerable and 10 unsupported questions per pilot language. Include scan errors, synonyms and English scientific terms mixed into regional questions.
- Proposed release targets per language are at least 27 of 30 expected pages in the top three and at least 9 of 10 unsupported questions declined. Inspect all failures. These are future test targets, not measured performance.
- Reject missing citations and nonexistent chunk IDs. Review factual support independently of whether a link exists. Require a teacher to verify the science, wording, narration, diagram, question and answer before publication.
- Start with the existing local model for extractive answers. Evaluate a separate structured generation model for script writing. The SRS names Gemini as the primary option. Only send approved, necessary excerpts to external services and exclude student identifiers and raw classroom photos.

### Video spending

The original ₹3,500–₹4,000 estimate is treated as a **generation experiment budget**. It does not establish a monthly hosting allowance. Use a proposed ₹3,500 software limit initially and hold back ₹500 if the full ₹4,000 is available.

The [Higgsfield Seedance 2.0 rate card](https://open.higgsfield.ai/models/bytedance/seedance-2.0/reference-to-video/playground) lists $0.0804 per second at 480p and $0.1735 at 720p without video input. The [API schema](https://open.higgsfield.ai/models/bytedance/seedance-2.0/reference-to-video/api-reference) supports 4–15 second clips and 9:16 framing. Recheck rates before spending. The website subscription and API balance are [billed separately](https://higgsfield.ai/creator-hub/help-center/integrations/what-is-the-higgsfield-api).

| Proposed experiment | Estimated cost at the SRS assumption of ₹90 per USD |
|---|---:|
| 12 accepted 12-second clips at 480p | ₹1,042 |
| Up to 6 additional 12-second attempts at 480p | ₹521 |
| 2 quality comparisons at 720p, 12 seconds each | ₹375 |
| **Video subtotal** | **₹1,938** |
| **Remaining under ₹3,500 for script generation, speech, taxes, fees and rate variation** | **₹1,562** |

Reserve the estimated spend atomically before submission. Persist the provider request ID. A timeout must trigger reconciliation before resubmission. Show estimated and actual spend separately. Never auto-retry an ambiguous paid request. Cache unchanged assets and count failed attempts in cost per accepted reel. Hosting, database, storage, bandwidth and backups need a separate quote based on the actual school size.

## 8. Release checklist

- [x] No demo role selector, generated engagement numbers, test accounts, example textbook citations or simulated jobs in the school environment.
- [ ] A verified teacher can create a reel from text and from an image, review citations, render through the real API, edit, publish and withdraw it.
- [ ] A student can sign in on a second device, watch the correct class feed, switch quality, view captions, practice, ask a cited question and resume later.
- [ ] Quiz scores, saves, media, moderation and budgets survive restart and are isolated by class and user. Tests include disabled users, direct file access and duplicate requests.
- [x] Complete a chess puzzle, play a legal game against the computer, resume after closing the app and finish a round of each mini-game offline. Sync results once on reconnect. Verify that optional game results do not change subject grades.
- [ ] A school admin can verify teachers, review reports, remove content, inspect spending and restore data. No external provider secrets are shipped to browsers.
- [ ] Test the original SRS target of retrieval under two seconds separately from answer generation. Record median and 95th-percentile times, render latency, output size and cost per accepted reel.
- [ ] Test accessible keyboard and touch navigation, reduced motion, captions, Marathi and Hindi text, weak connections and downloaded lesson playback. Explain that previously exported files cannot be remotely recalled.
- [ ] Confirm school participation, applicable privacy and consent requirements, retention periods, textbook reuse rights and third-party processing arrangements before using real student data.
- [ ] Run a supervised pilot. Measure completion, next-day recall, repeat mistakes, teacher edit time and data use. Report the sample size and limitations. Obtain teacher acceptance before wider release.

## 9. Play tab and educational games

Replace the single-game shortcut with a Play tab. Show **Resume game** when there is an unfinished session, then **Today's chess puzzle**, **Practice this chapter** and **All games**. Display the skill and approximate duration on each game card. Students can choose untimed play, request a hint or leave and return without losing progress.

| First release | Student activity | Skill to practice | Typical round |
|---|---|---|---|
| Chess | Learn legal moves, solve a mate-in-one or win-a-piece puzzle, or play a full game against the computer or a friend on the same device | Planning and checking consequences | 1–3 minutes per puzzle, full games at the student's pace |
| Number Target | Use the four given numbers once each and combine them with arithmetic operations to reach a target. For example, (8 − 2) × (3 + 1) = 24. | Mental arithmetic and order of operations | 2–3 minutes |
| Put It in Order | Arrange four to six shuffled steps of a process, then see why each step follows the previous one | Sequencing and scientific reasoning | 1–2 minutes |
| Science Match | Pair chapter terms with meanings or diagrams, then revisit a missed pair | Vocabulary and recall | 1–2 minutes |

### Chess implementation

- Start with untimed beginner and intermediate computer play, local two-player pass-and-play and a small set of original, checked puzzles. Use a maintained chess rules library and a computer opponent that runs in a background worker. Review licensing before bundling dependencies.
- Support tap-to-move, keyboard navigation, visible legal destinations, board coordinates, promotion choice, undo in practice and a short explanation after each puzzle. Use text and icons alongside colour.
- Save the starting position, move history, side to move, mode and difficulty. Rebuild the game from legal moves on resume so repeated positions and draw rules survive closing the app.
- Test castling, en passant, promotion, illegal moves, checkmate, stalemate, repetition and draw rules. Check that the computer responds on a low-end phone without blocking the controls.

### Learning and progress

- Keep the feed focused on lessons. Offer a relevant game after a reel when a teacher has linked one. A water-cycle lesson can lead to Put It in Order with a specified starting point. Chess remains available independently.
- Give teachers a preview of chapter activities before assigning them. Verify that each number puzzle is solvable and each ordering question has an unambiguous start and accepted order. Provide a tap alternative to dragging.
- Record completion, attempts, hints and personal bests by student. Show teachers aggregate results for assigned activities. Keep chess results separate from science mastery and leave public rankings off.
- Allocate **20–30 hours** to chess and **12–18 hours** to the Play tab, the two new mini-games and shared integration tests. Science Match persistence is already counted in M5.

### Later game options

Consider a small Sudoku board for logical deduction, pattern puzzles for visual reasoning, bilingual word puzzles for Marathi, Hindi and English vocabulary, and a circuit-building puzzle linked to electricity lessons. Add class-only online chess after testing invitations, disconnect recovery, fair play and moderation. Start without chat or public matchmaking.

## 10. Later platform options

After the release checks, prioritize teacher reply reels for common doubts, targeted revision recommendations and additional original characters. Consider multiplayer classroom games after validating the individual game. Public comments, direct messages, advertising, public student profiles and unrestricted student posting are excluded from this school-first plan.

## 11. Planning inputs

The baseline is the local VidyaReel SRS, the CEP field report, the subsequent feed and game requirements, and the current repository files. The survey involved 40 convenience-sample respondents. Treat it as a design signal and validate the workflow with the intended school. The schedule, release thresholds and cost allocation are proposed engineering decisions.
