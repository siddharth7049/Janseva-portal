ALTER TABLE grievances ADD COLUMN IF NOT EXISTS ward text NOT NULL DEFAULT 'Yelahanka Zone';
ALTER TABLE grievances ADD COLUMN IF NOT EXISTS urgency_score integer NOT NULL DEFAULT 35;
ALTER TABLE grievances ADD COLUMN IF NOT EXISTS sla_days integer NOT NULL DEFAULT 13;
ALTER TABLE grievances ADD COLUMN IF NOT EXISTS resolution_proof_url text;
ALTER TABLE grievances ADD COLUMN IF NOT EXISTS notification_simulated boolean NOT NULL DEFAULT false;
ALTER TABLE grievances ADD COLUMN IF NOT EXISTS upvotes integer NOT NULL DEFAULT 0;
ALTER TABLE grievances ADD COLUMN IF NOT EXISTS csat_rating integer;
ALTER TABLE grievances ADD COLUMN IF NOT EXISTS csat_feedback text;
ALTER TABLE grievances ADD COLUMN IF NOT EXISTS escalated boolean NOT NULL DEFAULT false;
ALTER TABLE grievances ADD COLUMN IF NOT EXISTS phone text;
ALTER TABLE grievances ADD COLUMN IF NOT EXISTS email text;

CREATE TABLE IF NOT EXISTS citizens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  phone text NOT NULL UNIQUE,
  email text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE grievances ADD COLUMN IF NOT EXISTS citizen_id uuid REFERENCES citizens(id) ON DELETE SET NULL;
ALTER TABLE citizens ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON citizens TO anon, authenticated;
