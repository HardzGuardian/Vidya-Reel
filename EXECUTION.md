# VidyaReel implementation record

The [build plan](BUILD_PLAN.md) defines the full release. The [setup guide](README.md) describes the working Windows school build. The application starts empty and requires a local administrator. Test data uses separate databases.

| Stage | Implemented locally | Remaining acceptance work |
|---|---|---|
| M0 · Baseline | Git tags, isolated PostgreSQL and pgvector, versioned schema, private local media, backup and recovery drill | School-managed hosting and automated encrypted backup retention |
| M1 · School | One-time bootstrap, login, reset command, staff approval, expiring class codes, server-authorized MP4 playback and review, teacher publishing, withdrawal and retry-safe quiz results | Independent physical classroom devices |
| M2 · Retrieval | Teacher source editor, text and scan extraction, page-aware indexing, multilingual embeddings, BM25, scoped access, grounded excerpt selection and unsupported-query fallback | Labelled evaluation set, scan quality checks and language-specific retrieval benchmarks |
| M3 · Studio | Suggested topic, source-derived narration, automatic fill-in-the-blank question, choices and editable explanation. Teacher confirmation required. Includes application and recall choices for four concepts. | More subjects, handling of syllabus headings alone and teacher review in every language |
| M4 · Video | Queued MP4 rendering with speech, four animated teachers, editable storyboards, 15 visual choices, subtitles, preview and import. Neural English, Hindi and Marathi samples, four animated experiments, low-data playback, optional approval-gated Seedance integration | Live provider validation, invoice reconciliation and teacher pronunciation review |
| M5 · Learning | One active reel, swipe and button navigation, follows, saves, search, paged list, chapter playlists, quiz feedback, progress, missed-question retries, Ask and source page access | Server pagination, accessibility and device testing |
| M5a · Games | Computer chess, local two-player chess, three checked mate-in-one puzzles, three mini-games, hints, same-browser resumption and synchronized personal results | Assigned activities, larger puzzle bank and device trials |
| M6 · Operations | School reports, admin review, quiz aggregates, recent clips, temporary playback, encrypted 24-hour offline downloads, delayed feedback, separate practice totals, provider reservation limits and recovery tooling | School language settings, monitoring and live billing verification |
| M7 · Pilot | Local release and runbook | Choose the school environment, deploy over HTTPS, obtain approval, run supervised trials and measure learning outcomes |

## Verification evidence

- TypeScript, Prettier, production build and Ruff checks passed. The API integration test passed. The installed AnyIO pytest plugin emits a deprecation warning.
- The Chrome suite exercised administrator, teacher and mobile-width student sessions on one PC. It verified a Marathi publication, a wrong answer and retry, one offline attempt, restart, withdrawal, and a second English lesson built from reviewed notes. The test reloaded My reels and reopened the draft to check its citation.
- With Chrome offline after loading the app, the game suite completed a two-player checkmate, three puzzles and all three mini-games. It also checked a computer move and game recovery after reload. Seven results appeared after reconnection. API tests covered duplicate submissions and wrong-account rejection.
- A populated recovery drill copied three accounts, one class, one source, two lessons, four attempts, seven game results and four checksummed MP4 files to an independent recovery database and directory. Sessions were excluded.
- The school service uses port 8766. The test service uses port 8791. The historical prototype remains separate on port 8765. No paid API calls or public deployments were made.

## Second local release

- A synthetic multilingual smoke test checked four answerable queries and one unsupported query per language against four indexed pages. All 15 passed. A warm local run measured 5.1 ms median and 7.6 ms p95, excluding source ingestion and answer generation. These fixtures informed the matching changes, so the numbers do not measure independent classroom accuracy or large-library performance.
- The local renderer produced four original portrait examples and verified stream types, dimensions, durations and audio/video alignment. Use tests.render_samples to recreate the MP4s and inspect frames in .vr/samples. Teacher pronunciation assessment remains outstanding.
- Chrome reopened the app offline, rejected a wrong passphrase, played an encrypted download, queued a quiz answer and synchronized on reconnect. One Marathi test clip was 296,745 bytes at standard quality and 122,893 bytes with data saver.
- The API suite simulated provider submission, price mismatch, duplicate prevention, permissions, timeouts, failed host validation, downloads and school spending limits. The browser suite keeps paid generation disabled. No credentials or credits were used.

## Third local release

- Migration 011 adds a nullable storyboard to render jobs. Earlier single-presenter jobs remain playable. New jobs include the scene order, subject, visuals and cast in the render cache key.
- The lesson editor proposes scenes from cited material or a manual script. A visual selector, preview, character controls, reordering and clip reuse are available on the video step. Question scenes leave a short pause. The lesson quiz remains separate.
- The Python suite passed 51 tests. Chrome exercised three school roles, manual and source-based rendering, editing a storyboard at 390 pixels wide, invalid fractions, reusing a clip, publishing and offline playback. Physical phones still need classroom testing.
- Run `tests.story_samples` as a Python module to generate seven original examples under `.vr/stories`. The fixtures use teacher-written scripts to exercise animation and local speech. They check both streams, dimensions and timing. They do not evaluate retrieval accuracy. The external provider stayed disabled for the browser tests.

## Next execution order

1. Collect school-approved chapters and an independent teacher-labelled evaluation set. Review timing, vocabulary, student comprehension and pronunciation on physical phones.
2. Validate provider pricing and media-host access with the school’s authorized account before any paid test. Verify actual invoices and retention policies.
3. Configure production HTTPS hosting, backups, monitoring and the supervised school pilot. Track student recall and teacher edit time.
