ALTER TABLE food_entries ADD COLUMN product_names jsonb;
ALTER TABLE food_entries ADD COLUMN source_url text;
ALTER TABLE food_entries ADD COLUMN source_fetched_at timestamptz;
ALTER TABLE food_entries ADD CONSTRAINT product_names_object CHECK (product_names IS NULL OR jsonb_typeof(product_names) = 'object');
