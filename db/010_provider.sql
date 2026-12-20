CREATE TABLE provider_jobs (
 id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 teacher int NOT NULL REFERENCES accounts,
 prompt text NOT NULL,
 language text NOT NULL,
 duration int NOT NULL CHECK(duration BETWEEN 4 AND 15),
 estimate int NOT NULL CHECK(estimate>0),
 state text NOT NULL DEFAULT 'review' CHECK(state IN ('review','declined','submitting','unknown','queued','in_progress','completed','failed','nsfw','canceled','deleted')),
 provider_id uuid UNIQUE,
 approved_by int REFERENCES accounts,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(teacher,prompt,language,duration)
);
