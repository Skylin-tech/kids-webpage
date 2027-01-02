CREATE TABLE IF NOT EXISTS events(
 id serial PRIMARY KEY,title text NOT NULL,description text NOT NULL DEFAULT '',
 venue text NOT NULL,starts timestamptz,deadline timestamptz,capacity int CHECK(capacity>0),
 published boolean DEFAULT false, enabled boolean DEFAULT false,qr boolean DEFAULT false,
 token text UNIQUE NOT NULL,passes boolean DEFAULT false,poster text DEFAULT '',scans integer NOT NULL DEFAULT 0
);
ALTER TABLE events ADD COLUMN IF NOT EXISTS end_date text;
CREATE TABLE IF NOT EXISTS submissions(
 id uuid PRIMARY KEY,event integer NOT NULL REFERENCES events, teacher boolean NOT NULL,
 source text NOT NULL,consented timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS participants(
 id serial PRIMARY KEY,submission uuid NOT NULL REFERENCES submissions,
 name text NOT NULL,grade text NOT NULL,school text NOT NULL,adult text NOT NULL,
 mobile text NOT NULL,email text NOT NULL,pass text UNIQUE NOT NULL,
 cancelled boolean DEFAULT false,attended timestamptz
);
CREATE INDEX IF NOT EXISTS participant_submission ON participants(submission);
CREATE INDEX IF NOT EXISTS submissions_event ON submissions(event);
CREATE TABLE IF NOT EXISTS staff_account(
 id integer PRIMARY KEY CHECK(id=1),
 email_cipher bytea NOT NULL, salt bytea NOT NULL, password_hash bytea NOT NULL
);
CREATE TABLE IF NOT EXISTS staff_sessions(
 refresh_digest text PRIMARY KEY, access_digest text UNIQUE NOT NULL,
 staff_id integer NOT NULL REFERENCES staff_account ON DELETE CASCADE,
 access_until timestamptz NOT NULL, refresh_until timestamptz NOT NULL,
 absolute_until timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS enquiries (
 id uuid PRIMARY KEY,
 parent text NOT NULL,
 mobile text NOT NULL,
 kind text NOT NULL CHECK (kind IN ('Admission','Visit')),
 message text NOT NULL,
 status text NOT NULL DEFAULT 'New' CHECK (status IN ('New','Contacted','Closed')),
 created timestamptz NOT NULL DEFAULT now()
);
INSERT INTO events(title,description,venue,published,enabled,qr,passes,token)
SELECT 'Drawing Competition','Open to children from all schools. Come create, explore and shine!','Glittering Play School',true,true,true,true,gen_random_uuid()::text
WHERE NOT EXISTS(SELECT 1 FROM events);
