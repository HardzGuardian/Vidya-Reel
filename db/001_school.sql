CREATE TABLE school (
    id int PRIMARY KEY DEFAULT 1 CHECK (id=1),
    name text NOT NULL
);
CREATE TABLE accounts (
    id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username text UNIQUE NOT NULL,
    name text NOT NULL,
    role text NOT NULL CHECK (role IN ('admin','teacher','student')),
    status text NOT NULL CHECK (status IN ('pending','active','disabled')),
    password_hash text NOT NULL,
    created_at timestamptz DEFAULT now()
);
CREATE TABLE sessions (
    digest text PRIMARY KEY,
    user_id int NOT NULL REFERENCES accounts ON DELETE CASCADE,
    expires timestamptz NOT NULL DEFAULT now()+interval '7 days'
);
CREATE INDEX sessions_user ON sessions(user_id);
CREATE TABLE classes (
    id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    teacher int NOT NULL REFERENCES accounts,
    title text NOT NULL,
    code text NOT NULL UNIQUE,
    expires timestamptz NOT NULL DEFAULT now()+interval '7 days'
);
CREATE TABLE members (
    class_id int REFERENCES classes,
    student int REFERENCES accounts,
    active boolean NOT NULL DEFAULT true,
    PRIMARY KEY(class_id,student)
);
CREATE TABLE reels (
    id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    class_id int NOT NULL REFERENCES classes,
    title text NOT NULL,
    subject text NOT NULL,
    language text NOT NULL,
    source text NOT NULL,
    media uuid NOT NULL UNIQUE,
    question text NOT NULL,
    choices text[] NOT NULL CHECK(cardinality(choices)=3),
    correct smallint NOT NULL CHECK(correct BETWEEN 0 AND 2),
    explanation text NOT NULL,
    state text NOT NULL DEFAULT 'draft' CHECK(state IN ('draft','published','withdrawn','blocked')),
    created_at timestamptz NOT NULL DEFAULT now(),
    reviewed_at timestamptz,
    published_at timestamptz,
    CHECK(state!='published' OR reviewed_at IS NOT NULL)
);
CREATE INDEX class_reels ON reels(class_id,state,published_at DESC);
CREATE TABLE attempts (
    student int NOT NULL REFERENCES accounts,
    request_id uuid NOT NULL,
    reel int NOT NULL REFERENCES reels,
    choice smallint NOT NULL CHECK(choice BETWEEN 0 AND 2),
    right_answer boolean NOT NULL,
    created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    PRIMARY KEY(student,request_id)
);
CREATE INDEX attempts_reel ON attempts(reel,student,created_at DESC);
CREATE TABLE activity (
    student int REFERENCES accounts,
    reel int REFERENCES reels,
    liked boolean NOT NULL DEFAULT false,
    saved boolean NOT NULL DEFAULT false,
    PRIMARY KEY(student,reel)
);
CREATE TABLE audit (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    actor int REFERENCES accounts,
    action text NOT NULL,
    target int NOT NULL,
    created_at timestamptz DEFAULT now()
);
