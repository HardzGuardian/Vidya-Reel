ALTER TABLE render_jobs DROP CONSTRAINT render_jobs_artwork_check;
ALTER TABLE render_jobs ADD CONSTRAINT render_jobs_artwork_check CHECK(artwork BETWEEN 0 AND 7);
