CREATE TABLE follows (
    student int REFERENCES accounts ON DELETE CASCADE,
    teacher int REFERENCES accounts ON DELETE CASCADE,
    PRIMARY KEY(student,teacher)
);
CREATE TABLE reports (
    student int REFERENCES accounts ON DELETE CASCADE,
    reel int REFERENCES reels ON DELETE CASCADE,
    reason text NOT NULL CHECK (reason IN ('Incorrect information','Inappropriate content','Playback problem','Other concern')),
    created_at timestamptz NOT NULL DEFAULT now(),
    resolved_at timestamptz,
    PRIMARY KEY(student,reel)
);
CREATE INDEX pending_reports ON reports(reel) WHERE resolved_at IS NULL;
