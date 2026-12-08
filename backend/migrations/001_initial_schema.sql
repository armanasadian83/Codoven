CREATE TABLE services (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200)
);

CREATE TABLE admins (
  id UUID PRIMARY KEY,
  name VARCHAR(100) NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 100),
  email VARCHAR(254) NOT NULL CHECK (char_length(btrim(email)) BETWEEN 3 AND 254),
  phone VARCHAR(30) NOT NULL DEFAULT ''
    CHECK (phone = '' OR phone ~ '^\+?[0-9]{8,15}$'),
  role VARCHAR(20) NOT NULL CHECK (role IN ('manager', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX admins_email_unique ON admins (lower(email));

CREATE TABLE requests (
  id UUID PRIMARY KEY,
  name VARCHAR(100) NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 100),
  phone VARCHAR(30) NOT NULL CHECK (phone ~ '^\+?[0-9]{8,15}$'),
  description TEXT NOT NULL CHECK (char_length(btrim(description)) BETWEEN 10 AND 2000),
  status VARCHAR(20) NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'in_progress', 'completed', 'archived')),
  internal_note TEXT NOT NULL DEFAULT '' CHECK (char_length(internal_note) <= 4000),
  assigned_admin_id UUID REFERENCES admins(id) ON DELETE SET NULL,
  submission_key UUID UNIQUE,
  submission_hash VARCHAR(64),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (
    (submission_key IS NULL AND submission_hash IS NULL)
    OR (submission_key IS NOT NULL AND submission_hash IS NOT NULL
      AND submission_hash ~ '^[0-9a-f]{64}$')
  )
);

CREATE INDEX requests_created_at_idx ON requests (created_at DESC, id DESC);
CREATE INDEX requests_status_created_at_idx ON requests (status, created_at DESC, id DESC);
CREATE INDEX requests_assigned_admin_idx ON requests (assigned_admin_id);

CREATE TABLE request_services (
  request_id UUID NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
  service_id TEXT NOT NULL REFERENCES services(id),
  PRIMARY KEY (request_id, service_id)
);

CREATE INDEX request_services_service_request_idx ON request_services (service_id, request_id);

CREATE TABLE request_history (
  id UUID PRIMARY KEY,
  request_id UUID NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
  from_status VARCHAR(20)
    CHECK (from_status IN ('new', 'in_progress', 'completed', 'archived')),
  to_status VARCHAR(20) NOT NULL
    CHECK (to_status IN ('new', 'in_progress', 'completed', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX request_history_request_created_idx ON request_history (request_id, created_at, id);

INSERT INTO services (id, title) VALUES
  ('website', 'طراحی و توسعه وب‌سایت'),
  ('telegram', 'ربات تلگرام'),
  ('ai', 'یکپارچه‌سازی هوش مصنوعی'),
  ('mobile', 'اپلیکیشن موبایل'),
  ('wordpress', 'وب‌سایت وردپرسی'),
  ('cms', 'سیستم مدیریت محتوا'),
  ('crm', 'راهکارهای CRM');
