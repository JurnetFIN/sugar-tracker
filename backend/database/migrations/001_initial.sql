CREATE TABLE users (
  id uuid PRIMARY KEY,
  name text,
  email text UNIQUE,
  email_verified timestamptz,
  image text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE accounts (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type text NOT NULL,
  provider text NOT NULL,
  provider_account_id text NOT NULL,
  PRIMARY KEY (provider, provider_account_id)
);
CREATE INDEX accounts_user_idx ON accounts(user_id);
CREATE TABLE sessions (
  session_token text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires timestamptz NOT NULL
);
CREATE INDEX sessions_user_idx ON sessions(user_id);
CREATE INDEX sessions_expiry_idx ON sessions(expires);
CREATE TABLE preferences (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  weight_kg double precision CHECK (weight_kg BETWEEN 10 AND 500)
);
CREATE TABLE food_entries (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  consumed_on date NOT NULL CHECK (consumed_on BETWEEN '1900-01-01' AND '2100-12-31'),
  quantity double precision NOT NULL CHECK (quantity > 0 AND quantity <= 100000),
  product_id text NOT NULL,
  product_name text NOT NULL,
  unit text NOT NULL CHECK (unit IN ('g', 'ml')),
  sugar_per_100 double precision CHECK (sugar_per_100 >= 0 AND sugar_per_100 <= 1000),
  energy_per_100 double precision CHECK (energy_per_100 >= 0 AND energy_per_100 <= 10000),
  source text NOT NULL,
  snapshot_at timestamptz NOT NULL DEFAULT now(),
  CHECK (unit <> 'g' OR sugar_per_100 IS NULL OR sugar_per_100 <= 100)
);
CREATE INDEX food_user_date_idx ON food_entries(user_id, consumed_on);
CREATE TABLE activity_entries (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  performed_on date NOT NULL CHECK (performed_on BETWEEN '1900-01-01' AND '2100-12-31'),
  activity_code text NOT NULL,
  activity_name text NOT NULL,
  met double precision NOT NULL CHECK (met BETWEEN 1 AND 30),
  met_source text NOT NULL,
  minutes double precision NOT NULL CHECK (minutes > 0 AND minutes <= 1440),
  weight_kg double precision CHECK (weight_kg BETWEEN 10 AND 500),
  intensity text CHECK (intensity IN ('light', 'moderate', 'vigorous')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX activity_user_date_idx ON activity_entries(user_id, performed_on);
