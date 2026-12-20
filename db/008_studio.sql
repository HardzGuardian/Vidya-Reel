ALTER TABLE render_jobs
 ADD COLUMN voice text NOT NULL DEFAULT 'classic' CHECK(voice IN ('classic','neural')),
 ADD COLUMN pace integer NOT NULL DEFAULT 100 CHECK(pace BETWEEN 85 AND 115),
 ADD COLUMN scene text NOT NULL DEFAULT 'none' CHECK(scene IN ('none','inertia','evaporation','circuit','plant')),
 ADD COLUMN version integer NOT NULL DEFAULT 1;
