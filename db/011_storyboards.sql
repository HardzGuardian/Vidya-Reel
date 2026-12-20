ALTER TABLE render_jobs ADD COLUMN storyboard jsonb;
ALTER TABLE render_jobs ADD CONSTRAINT storyboard_structure CHECK (
    storyboard IS NULL OR (jsonb_typeof(storyboard) = 'object' AND
      jsonb_typeof(storyboard->'scenes') = 'array' AND jsonb_array_length(storyboard->'scenes') BETWEEN 1 AND 8)
);
