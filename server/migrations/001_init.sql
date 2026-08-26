-- Relational core: users, courses, enrollment, materials, bookmarks, notifications.
-- Vector storage lives in 002 because its dimension depends on the embedding provider.

CREATE TABLE users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email         text        NOT NULL,
  password_hash text        NOT NULL,
  full_name     text        NOT NULL,
  role          text        NOT NULL CHECK (role IN ('student', 'teacher')),
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_lower_key ON users (lower(email));

CREATE TABLE courses (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code        text        NOT NULL,
  title       text        NOT NULL,
  description text,
  teacher_id  uuid        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX courses_code_lower_key ON courses (lower(code));
CREATE INDEX courses_teacher_idx ON courses (teacher_id);

CREATE TABLE enrollments (
  course_id   uuid        NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  student_id  uuid        NOT NULL REFERENCES users(id)   ON DELETE CASCADE,
  enrolled_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (course_id, student_id)
);
CREATE INDEX enrollments_student_idx ON enrollments (student_id);

-- approval_status is the Teacher-Enforced Content Lock. Every retrieval query
-- filters on it; nothing may read chunks whose parent material is not 'approved'.
CREATE TABLE materials (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id         uuid        NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title             text        NOT NULL,
  doc_type          text        NOT NULL CHECK (doc_type IN ('lecture', 'lab', 'assignment', 'quiz', 'notes')),
  week              integer,
  topic_tags        text[]      NOT NULL DEFAULT '{}',
  storage_path      text        NOT NULL,
  original_filename text        NOT NULL,
  mime_type         text        NOT NULL,
  size_bytes        bigint      NOT NULL,
  page_count        integer,
  uploaded_by       uuid        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  approval_status   text        NOT NULL DEFAULT 'draft' CHECK (approval_status IN ('draft', 'approved')),
  approved_at       timestamptz,
  approved_by       uuid        REFERENCES users(id) ON DELETE SET NULL,
  ingest_status     text        NOT NULL DEFAULT 'pending' CHECK (ingest_status IN ('pending', 'processing', 'ready', 'failed')),
  ingest_error      text,
  created_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT materials_approved_has_timestamp
    CHECK ((approval_status = 'approved') = (approved_at IS NOT NULL))
);
CREATE INDEX materials_course_idx   ON materials (course_id);
CREATE INDEX materials_approved_idx ON materials (course_id, approval_status);
CREATE INDEX materials_tags_idx     ON materials USING gin (topic_tags);

CREATE TABLE bookmarks (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id  uuid        NOT NULL REFERENCES users(id)     ON DELETE CASCADE,
  material_id uuid        NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
  note        text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, material_id)
);

CREATE TABLE notifications (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid        NOT NULL REFERENCES users(id)    ON DELETE CASCADE,
  course_id  uuid        REFERENCES courses(id)           ON DELETE CASCADE,
  type       text        NOT NULL,
  title      text        NOT NULL,
  body       text,
  read_at    timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user_unread_idx ON notifications (user_id, read_at);
