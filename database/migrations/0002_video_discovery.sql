-- =============================================================================
-- ISLAMIC AI — VIDEO DISCOVERY & MODERATION SCHEMA (PostgreSQL)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.video_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id varchar(64) NOT NULL UNIQUE,
  channel_title varchar(200) NOT NULL,
  status varchar(24) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('approved', 'pending', 'blocked')),
  default_category varchar(64),
  notes text,
  moderated_by varchar(128),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS ix_video_channels_status ON public.video_channels (status);

CREATE TABLE IF NOT EXISTS public.video_moderations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id varchar(32) NOT NULL UNIQUE,
  channel_id varchar(64),
  title varchar(300),
  status varchar(24) NOT NULL DEFAULT 'approved'
    CHECK (status IN ('approved', 'blocked')),
  category varchar(64),
  notes text,
  moderated_by varchar(128),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS ix_video_moderations_status ON public.video_moderations (status);

CREATE TABLE IF NOT EXISTS public.video_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id varchar(32) NOT NULL,
  channel_id varchar(64),
  video_title varchar(300),
  reason varchar(100) NOT NULL,
  details text,
  reporter_id varchar(128) NOT NULL DEFAULT 'anonymous',
  status varchar(24) NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'reviewed', 'dismissed', 'actioned')),
  reviewed_by varchar(128),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS ix_video_reports_status_created
  ON public.video_reports (status, created_at DESC);
