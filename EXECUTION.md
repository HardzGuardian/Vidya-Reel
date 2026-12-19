# Implementation record

Baseline commit is tagged `prototype-baseline`. The school build uses separate entry points and storage. No existing sample data is enrolled automatically.

| Order | Work | Evidence required | Status |
|---|---|---|---|
| 1 | Archive, isolate and test previous implementation | Git tag, offline browser tests, local workflow, six retrieval cases | Passed |
| 2 | Independent PostgreSQL, vector extension, migrations and media | Private cluster, separate database role, restore drill | Passed on empty database |
| 3 | Identity and classes | Bootstrap once, session checks, teacher approval, invite expiry and revocation | API checks passed |
| 4 | Real lesson loop | Upload, review, publication, video authorization, grading and teacher results | Passed |
| 5 | Verify M1 | Independent browser sessions, restart, isolation and withdrawal | Passed with three Chrome contexts on one PC |
| 6 | M2–M4 | Class-restricted source library, generation and video jobs | In progress |
| 7 | M5–M5a | Learning feed, saved progress and games including chess | Queued |
| 8 | M6–M7 | Offline and operations, staging, school deployment and pilot | Queued |

See BUILD_PLAN.md for dependencies and acceptance criteria. Keep paid media and external deployment separate from local tests.



