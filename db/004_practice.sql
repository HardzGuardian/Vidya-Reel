ALTER TABLE accounts ADD COLUMN practice_id uuid NOT NULL UNIQUE DEFAULT gen_random_uuid();
CREATE TABLE practice (
  student int NOT NULL REFERENCES accounts ON DELETE CASCADE,
  round_id uuid NOT NULL,
  game text NOT NULL CHECK (game IN ('chess','mate','match','target','order')),
  tries int NOT NULL CHECK (tries>0),
  hints int NOT NULL CHECK (hints>=0),
  outcome text NOT NULL CHECK (outcome IN ('solved','white','black','draw')),
  finished_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (student,round_id)
);
