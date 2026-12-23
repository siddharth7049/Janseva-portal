CREATE TABLE IF NOT EXISTS grievances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tracking_id text UNIQUE NOT NULL,
  full_name text NOT NULL,
  contact text NOT NULL,
  category text NOT NULL,
  department text NOT NULL,
  location_text text NOT NULL DEFAULT '',
  pincode text NOT NULL DEFAULT '',
  latitude float8,
  longitude float8,
  description text NOT NULL,
  language text NOT NULL DEFAULT 'en',
  status text NOT NULL DEFAULT 'Pending',
  urgency text NOT NULL DEFAULT 'Medium',
  assigned_officer text,
  resolution_remark text,
  image_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grievance_id uuid NOT NULL REFERENCES grievances(id) ON DELETE CASCADE,
  event text NOT NULL,
  actor text NOT NULL DEFAULT 'System',
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE grievances ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON grievances TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON audit_log TO anon, authenticated;
