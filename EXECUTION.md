# VidyaReel implementation record

The [build plan](BUILD_PLAN.md) defines the full release. The [setup guide](README.md) describes the working Windows school build. The application starts empty and requires a local administrator. Test data uses separate databases.

| Stage | Implemented locally | Remaining acceptance work |
|---|---|---|
| M0 · Baseline | Git tags, isolated PostgreSQL and pgvector, versioned schema, private local media, backup and recovery drill | School-managed hosting and automated encrypted backup retention |
| M1 · School | One-time bootstrap, login, reset command, staff approval, expiring class codes, server-authorized MP4 playback and review, teacher publishing, withdrawal and retry-safe quiz results | Independent physical classroom devices |
| M2 · Retrieval | Teacher source editor, text and scan extraction, page-aware indexing, multilingual embeddings, BM25, scoped access, grounded excerpt selection and unsupported-query fallback | Labelled evaluation set, scan quality checks and language-specific retrieval benchmarks |
| M3 · Studio | Suggested topic, source-derived narration, automatic fill-in-the-blank question, choices and editable explanation. Teacher confirmation required | More question types, handling of syllabus headings alone and review in every language |
| M4 · Video | Queued MP4 rendering with speech, animated cat or illustrated scenes, subtitles, preview and import. English and Marathi tested through UI. Hindi rendered directly | Higgsfield API, spending controls, multi-quality delivery and teacher pronunciation review |
| M5 · Learning | One active reel, swipe and button navigation, follows, saves, search, paged list, quiz feedback, progress, missed-question retries, Ask and source page access | Server pagination, authored chapter playlists, accessibility and device testing |
| M5a · Games | Computer chess, local two-player chess, three checked mate-in-one puzzles, three mini-games, hints, same-browser resumption and synchronized personal results | Assigned activities, larger puzzle bank and device trials |
| M6 · Operations | School reports, admin review, quiz aggregates, recent clips, temporary offline playback, delayed quiz feedback, separate practice totals and recovery tooling | Persistent offline packs, school language settings, monitoring and provider budgets |
| M7 · Pilot | Local release and runbook | Choose the school environment, deploy over HTTPS, obtain approval, run supervised trials and measure learning outcomes |

## Verification evidence

- TypeScript, Prettier, production build and Ruff checks passed. The API integration test passed. The installed AnyIO pytest plugin emits a deprecation warning.
- The Chrome suite exercised administrator, teacher and mobile-width student sessions on one PC. It verified a Marathi publication, a wrong answer and retry, one offline attempt, restart, withdrawal, and a second English lesson built from reviewed notes. The test reloaded My reels and reopened the draft to check its citation.
- With Chrome offline after loading the app, the game suite completed a two-player checkmate, three puzzles and all three mini-games. It also checked a computer move and game recovery after reload. Seven results appeared after reconnection. API tests covered duplicate submissions and wrong-account rejection.
- A populated recovery drill copied three accounts, one class, one source, two lessons, three attempts, seven game results and four checksummed MP4 files to an independent recovery database and directory. Sessions were excluded.
- The school service uses port 8766. The test service uses port 8791. The historical prototype remains separate on port 8765. No paid API calls or public deployments were made.

## Next execution order

1. Benchmark retrieval and speech quality using approved Marathi, Hindi and English material. Add regression cases for unsupported syllabus topics and low-quality scans.
2. Add low-data playback, chapter playlists and durable offline lesson packs with explicit device retention controls.
3. Integrate the paid provider after confirming account access, a spending ceiling, rights to uploaded material and the school’s data policy. Keep publication separate from generation.
4. Complete deployment hardening, monitor backups and run the supervised physical-device pilot. Record school feedback in the next release checklist.
